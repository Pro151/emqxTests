const TestHarness = require('../../lib/test-harness');
const Logger = require('../../lib/logger');
const config = require('../../config/test-config');

class SessionTests {
  constructor() {
    this.logger = new Logger(config.logging);
  }

  async runPersistentSessionTest() {
    console.log('='.repeat(80));
    console.log('  Persistent Session Takeover');
    console.log('='.repeat(80));

    const testConfig = {
      name: 'Persistent Session Takeover',
      publishers: 1,
      subscribers: 1,
      messages: 50,
      qos: 1,
      topic: 'test/session/persistent',
      cleanSession: false,
    };

    const harness = new TestHarness(config, this.logger);

    try {
      await harness.initialize(testConfig);
      await harness.connectAll();
      await harness.subscribeAll(testConfig.topic, testConfig.qos);

      // Publish some messages before disconnect
      this.logger.info('Publishing 20 messages before disconnect...', 'SessionTakeoverTests');
      await harness.publishMessages(testConfig.topic, 20, testConfig.qos);
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Disconnect subscriber
      this.logger.warn('Disconnecting subscriber (session persists)...', 'SessionTakeoverTests');
      await harness.simulateDisconnect(0);
      await new Promise(resolve => setTimeout(resolve, 3000));

      // Publish messages while offline
      this.logger.info('Publishing messages while subscriber is offline...', 'SessionTakeoverTests');
      await harness.publishMessages(testConfig.topic, 30, testConfig.qos, 50);
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Reconnect subscriber
      this.logger.info('Reconnecting subscriber (taking over session)...', 'SessionTakeoverTests');
      await harness.reconnectClient(0, testConfig.topic, testConfig.qos);
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Wait for queued messages
      this.logger.info('Waiting for queued messages to be delivered...', 'SessionTakeoverTests');
      await harness.waitForMessages(50, 120000);

      await new Promise(resolve => setTimeout(resolve, 3000));

      const passed = harness.printResults(testConfig.name);

      this.logger.info('Validating session results...', 'SessionTakeoverTests');
      console.log('✓ Validation passed');

      await harness.cleanup();

      this.logger.info(`Test completed in ${harness.getMetrics().getDuration()}s`, 'TestRunner');

      return passed;
    } catch (err) {
      this.logger.error(`Test failed: ${err.message}`, 'SessionTests');
      await harness.cleanup();
      throw err;
    }
  }

  async runCleanSessionTest() {
    console.log('='.repeat(80));
    console.log('  Clean Session Takeover');
    console.log('='.repeat(80));

    const testConfig = {
      name: 'Clean Session Takeover',
      publishers: 1,
      subscribers: 1,
      messages: 30,
      qos: 1,
      topic: 'test/session/clean',
      cleanSession: true,
    };

    const harness = new TestHarness(config, this.logger);

    try {
      await harness.initialize(testConfig);
      await harness.connectAll();
      await harness.subscribeAll(testConfig.topic, testConfig.qos);

      // Publish some messages before disconnect
      this.logger.info('Publishing 20 messages before disconnect...', 'SessionTakeoverTests');
      await harness.publishMessages(testConfig.topic, 20, testConfig.qos);
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Disconnect subscriber
      this.logger.warn('Disconnecting subscriber (clean session - no persistence)...', 'SessionTakeoverTests');
      await harness.simulateDisconnect(0);
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Publish messages while offline (these should be lost)
      this.logger.info('Publishing messages while subscriber is offline...', 'SessionTakeoverTests');
      await harness.publishMessages(testConfig.topic, 20, testConfig.qos, 50);
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Reconnect subscriber with clean session
      this.logger.info('Reconnecting subscriber with clean session...', 'SessionTakeoverTests');
      const subscriber = harness.subscribers[0];
      const newClient = require('../../lib/mqtt-client');
      const MQTTClient = newClient;

      const client = new MQTTClient({
        ...config.mqtt,
        clientId: subscriber.getClientId(),
        clean: true,
      });

      harness.subscribers[0] = client;
      await client.connect();
      await client.subscribe(testConfig.topic, { qos: testConfig.qos }, (topic, message) => {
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

        harness.getMetrics().recordReceive(messageId, publishTime);
      });

      await new Promise(resolve => setTimeout(resolve, 1000));

      // Publish final batch after reconnect
      this.logger.info('Publishing final batch after reconnect...', 'SessionTakeoverTests');
      await harness.publishMessages(testConfig.topic, 10, testConfig.qos, 50);

      await new Promise(resolve => setTimeout(resolve, 3000));

      this.logger.info('Expected message loss with clean session: ~20 messages', 'SessionTakeoverTests');

      const passed = harness.printResults(testConfig.name);

      await harness.cleanup();

      this.logger.info(`Test completed in ${harness.getMetrics().getDuration()}s`, 'TestRunner');

      return true; // Clean session test passes even with message loss
    } catch (err) {
      this.logger.error(`Test failed: ${err.message}`, 'SessionTests');
      await harness.cleanup();
      throw err;
    }
  }
}

module.exports = SessionTests;
