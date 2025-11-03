const MQTTClient = require('./mqtt-client');
const MetricsCollector = require('./metrics-collector');

class TestHarness {
  constructor(config, logger) {
    this.config = config;
    this.logger = logger;
    this.publishers = [];
    this.subscribers = [];
    this.metrics = new MetricsCollector();
    this.messageMap = new Map(); // For tracking message IDs
  }

  async initialize(testConfig) {
    this.logger.info(`Initializing test: ${testConfig.name}`, 'TestHarness');
    this.logger.info(
      `Publishers: ${testConfig.publishers}, Subscribers: ${testConfig.subscribers}`,
      'TestHarness'
    );
    this.logger.info(
      `Messages: ${testConfig.messages}, QoS: ${testConfig.qos}, Topic: ${testConfig.topic}`,
      'TestHarness'
    );

    // Create publishers
    for (let i = 0; i < testConfig.publishers; i++) {
      const client = new MQTTClient({
        ...this.config.mqtt,
        clientId: `pub-${testConfig.name}-${i}`,
        host: this.config.broker.host,
        port: this.config.broker.port,
        clean: testConfig.cleanSession !== undefined ? testConfig.cleanSession : true,
      });
      this.publishers.push(client);
    }

    // Create subscribers
    for (let i = 0; i < testConfig.subscribers; i++) {
      const client = new MQTTClient({
        ...this.config.mqtt,
        clientId: `sub-${testConfig.name}-${i}`,
        host: this.config.broker.host,
        port: this.config.broker.port,
        clean: testConfig.cleanSession !== undefined ? testConfig.cleanSession : true,
      });
      this.subscribers.push(client);
    }

    this.logger.info(
      `Created ${this.publishers.length} publishers and ${this.subscribers.length} subscribers`,
      'TestHarness'
    );
  }

  async connectAll() {
    this.logger.info('Connecting all clients...', 'TestHarness');
    const connections = [
      ...this.publishers.map((p) => p.connect()),
      ...this.subscribers.map((s) => s.connect()),
    ];
    await Promise.all(connections);
    console.log('✓ All clients connected');
  }

  async subscribeAll(topic, qos) {
    this.logger.info(`Subscribing all subscribers to ${topic}`, 'TestHarness');

    const subscribePromises = this.subscribers.map((sub) =>
      sub.subscribe(topic, { qos }, (receivedTopic, message, packet) => {
        const payload = message.toString();
        let messageId = payload;
        let publishTime = null;

        try {
          const parsed = JSON.parse(payload);
          messageId = parsed.id || payload;
          publishTime = parsed.timestamp || null;
        } catch (e) {
          // Not JSON, use raw payload as ID
        }

        this.metrics.recordReceive(messageId, publishTime);
      })
    );

    await Promise.all(subscribePromises);
    console.log(`✓ All subscribers subscribed to ${topic}`);
  }

  async publishMessages(topic, count, qos, delayMs = 10) {
    this.logger.info(`Publishing ${count} messages from each publisher...`, 'TestHarness');

    const publishPromises = [];
    const messagesPerPublisher = count;

    for (let pubIdx = 0; pubIdx < this.publishers.length; pubIdx++) {
      const publisher = this.publishers[pubIdx];

      for (let msgIdx = 0; msgIdx < messagesPerPublisher; msgIdx++) {
        const messageId = `pub${pubIdx}-msg${msgIdx}`;
        const payload = JSON.stringify({
          id: messageId,
          publisher: pubIdx,
          message: msgIdx,
          timestamp: Date.now(),
        });

        publishPromises.push(
          (async () => {
            if (delayMs > 0) {
              await this.sleep(delayMs * msgIdx);
            }
            await publisher.publish(topic, payload, { qos });
            this.metrics.recordPublish();
          })()
        );
      }
    }

    await Promise.all(publishPromises);
    console.log(`✓ Published ${this.publishers.length * count} messages`);
  }

  async waitForMessages(expectedCount, timeout = 60000) {
    this.logger.info(`Waiting for ${expectedCount} messages (timeout: ${timeout}ms)...`, 'TestHarness');

    const startTime = Date.now();
    while (Date.now() - startTime < timeout) {
      if (this.metrics.received >= expectedCount) {
        console.log(`✓ All ${expectedCount} messages received`);
        return;
      }
      await this.sleep(100);
    }

    throw new Error(
      `Timeout waiting for ${expectedCount} messages. Received: ${this.metrics.received}`
    );
  }

  async disconnectAll() {
    this.logger.info('Disconnecting all clients...', 'TestHarness');
    const disconnections = [
      ...this.publishers.map((p) => p.disconnect()),
      ...this.subscribers.map((s) => s.disconnect()),
    ];
    await Promise.all(disconnections);
    console.log('✓ All clients disconnected');
  }

  async simulateDisconnect(clientIndex) {
    this.logger.info(`Simulating disconnect for ${this.subscribers[clientIndex].getClientId()}`, 'TestHarness');
    this.subscribers[clientIndex].simulateDisconnect();
  }

  async reconnectClient(clientIndex, topic, qos) {
    this.logger.info(`Reconnecting ${this.subscribers[clientIndex].getClientId()}`, 'TestHarness');

    // Create new client with same ID but reconnect
    const oldClient = this.subscribers[clientIndex];
    const newClient = new MQTTClient({
      ...this.config.mqtt,
      clientId: oldClient.getClientId(),
      host: this.config.broker.host,
      port: this.config.broker.port,
      clean: false, // Persistent session
    });

    this.subscribers[clientIndex] = newClient;

    await newClient.connect();

    // Subscribe with message handler
    await newClient.subscribe(topic, { qos }, (receivedTopic, message, packet) => {
      const payload = message.toString();
      let messageId = payload;
      let publishTime = null;

      try {
        const parsed = JSON.parse(payload);
        messageId = parsed.id || payload;
        publishTime = parsed.timestamp || null;
      } catch (e) {
        // Not JSON
      }

      this.metrics.recordReceive(messageId, publishTime);
    });
  }

  getMetrics() {
    return this.metrics;
  }

  printResults(testName) {
    console.log('='.repeat(80));
    console.log(`  Test Results: ${testName}`);
    console.log('='.repeat(80));

    this.metrics.markEnd();
    this.metrics.printSummary(this.logger, testName);

    const summary = this.metrics.getSummary();
    const passed = summary.messages.lost === 0 && summary.messages.duplicates === 0;

    if (passed) {
      console.log('✓ Test PASSED');
    } else {
      console.log('✗ Test FAILED');
      if (summary.messages.lost > 0) {
        console.log(`  - Lost messages: ${summary.messages.lost}`);
      }
      if (summary.messages.duplicates > 0) {
        console.log(`  - Duplicate messages: ${summary.messages.duplicates}`);
      }
    }

    console.log('='.repeat(80));
    return passed;
  }

  async cleanup() {
    this.logger.info('Cleaning up test harness...', 'TestHarness');
    await this.disconnectAll();
    this.publishers = [];
    this.subscribers = [];
    this.metrics.reset();
    console.log('✓ Cleanup complete');
  }

  sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

module.exports = TestHarness;
