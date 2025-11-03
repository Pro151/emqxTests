const MQTTClient = require('../../lib/mqtt-client');
const config = require('../../config/test-config');

class SessionPersistenceTests {
  constructor() {
    this.tests = [];
    this.registerTests();
  }

  registerTests() {
    this.tests = [
      {
        name: 'should persist subscriptions across reconnects',
        fn: this.testPersistSubscriptions.bind(this),
      },
      {
        name: 'should not persist subscriptions with clean session',
        fn: this.testCleanSessionNoPersistence.bind(this),
      },
      {
        name: 'should queue messages for offline persistent session client',
        fn: this.testOfflineMessageQueue.bind(this),
        skip: false,
      },
      {
        name: 'should handle session expiry when reconnecting with clean=true',
        fn: this.testSessionExpiry.bind(this),
      },
      {
        name: 'should handle QoS 2 message persistence across reconnects',
        fn: this.testQos2Persistence.bind(this),
      },
      {
        name: 'should handle multiple subscriptions in persistent session',
        fn: this.testMultipleSubscriptionsPersist.bind(this),
        skip: false,
      },
    ];
  }

  async testPersistSubscriptions() {
    const clientId = `test-persist-sub-${Date.now()}`;

    // First connection: subscribe with persistent session
    const client1 = new MQTTClient({ ...config.mqtt, clientId, clean: false });
    await client1.connect();
    await client1.subscribe('test/session/persist', { qos: 1 });
    await client1.disconnect();

    await new Promise(resolve => setTimeout(resolve, 500));

    // Reconnect and verify subscription persists
    const client2 = new MQTTClient({ ...config.mqtt, clientId, clean: false });
    await client2.connect();

    const connack = client2.getConnack();
    if (!connack.sessionPresent) {
      throw new Error('Session should be present after reconnect');
    }

    await new Promise(resolve => setTimeout(resolve, 100));

    // Publish to topic
    const publisher = new MQTTClient(config.mqtt);
    await publisher.connect();
    await publisher.publish('test/session/persist', 'Test message', { qos: 1 });
    await publisher.disconnect();

    await new Promise(resolve => setTimeout(resolve, 500));

    const messages = client2.getMessages();
    if (messages.length !== 1) {
      throw new Error(`Expected 1 message from persisted subscription, got ${messages.length}`);
    }

    await client2.disconnect();
  }

  async testCleanSessionNoPersistence() {
    const clientId = `test-clean-${Date.now()}`;

    // First connection: subscribe with clean session
    const client1 = new MQTTClient({ ...config.mqtt, clientId, clean: true });
    await client1.connect();
    await client1.subscribe('test/session/clean', { qos: 1 });
    await client1.disconnect();

    await new Promise(resolve => setTimeout(resolve, 2000));

    // Reconnect with clean session
    const client2 = new MQTTClient({ ...config.mqtt, clientId, clean: true });
    await client2.connect();

    const connack = client2.getConnack();
    if (connack.sessionPresent) {
      throw new Error('Session should not be present with clean=true');
    }

    await new Promise(resolve => setTimeout(resolve, 100));

    // Publish to topic (should not receive as subscription not persisted)
    const publisher = new MQTTClient(config.mqtt);
    await publisher.connect();
    await publisher.publish('test/session/clean', 'Test message', { qos: 1 });
    await publisher.disconnect();

    await new Promise(resolve => setTimeout(resolve, 500));

    const messages = client2.getMessages();
    if (messages.length !== 0) {
      throw new Error(`Expected 0 messages with clean session, got ${messages.length}`);
    }

    await client2.disconnect();
  }

  async testOfflineMessageQueue() {
    const clientId = `test-offline-${Date.now()}`;

    // Connect and subscribe with persistent session
    const client1 = new MQTTClient({ ...config.mqtt, clientId, clean: false });
    await client1.connect();
    await client1.subscribe('test/session/offline', { qos: 1 });
    await new Promise(resolve => setTimeout(resolve, 100));
    await client1.disconnect();

    await new Promise(resolve => setTimeout(resolve, 500));

    // Publish messages while client is offline
    const publisher = new MQTTClient(config.mqtt);
    await publisher.connect();

    for (let i = 0; i < 5; i++) {
      await publisher.publish('test/session/offline', `Offline message ${i}`, { qos: 1 });
    }

    await publisher.disconnect();
    await new Promise(resolve => setTimeout(resolve, 500));

    // Reconnect and receive queued messages
    const client2 = new MQTTClient({ ...config.mqtt, clientId, clean: false });
    await client2.connect();

    await new Promise(resolve => setTimeout(resolve, 1000));

    const messages = client2.getMessages();
    if (messages.length !== 5) {
      throw new Error(`Expected 5 queued messages, got ${messages.length}`);
    }

    await client2.disconnect();
  }

  async testSessionExpiry() {
    const clientId = `test-expiry-${Date.now()}`;

    // Connect with persistent session
    const client1 = new MQTTClient({ ...config.mqtt, clientId, clean: false });
    await client1.connect();
    await client1.subscribe('test/session/expiry', { qos: 1 });
    await client1.disconnect();

    await new Promise(resolve => setTimeout(resolve, 500));

    // Reconnect with clean=true to clear session
    const client2 = new MQTTClient({ ...config.mqtt, clientId, clean: true });
    await client2.connect();

    const connack = client2.getConnack();
    if (connack.sessionPresent) {
      throw new Error('Session should be cleared when reconnecting with clean=true');
    }

    await new Promise(resolve => setTimeout(resolve, 100));

    // Publish (should not receive as session was cleared)
    const publisher = new MQTTClient(config.mqtt);
    await publisher.connect();
    await publisher.publish('test/session/expiry', 'Test message', { qos: 1 });
    await publisher.disconnect();

    await new Promise(resolve => setTimeout(resolve, 2000));

    const messages = client2.getMessages();
    if (messages.length !== 0) {
      throw new Error(`Expected 0 messages after session expiry, got ${messages.length}`);
    }

    await client2.disconnect();
  }

  async testQos2Persistence() {
    const clientId = `test-qos2-persist-${Date.now()}`;

    // Connect and subscribe with QoS 2
    const client1 = new MQTTClient({ ...config.mqtt, clientId, clean: false });
    await client1.connect();
    await client1.subscribe('test/session/qos2', { qos: 2 });
    await new Promise(resolve => setTimeout(resolve, 100));
    await client1.disconnect();

    await new Promise(resolve => setTimeout(resolve, 500));

    // Publish QoS 2 message while offline
    const publisher = new MQTTClient(config.mqtt);
    await publisher.connect();
    await publisher.publish('test/session/qos2', 'QoS 2 offline message', { qos: 2 });
    await publisher.disconnect();

    await new Promise(resolve => setTimeout(resolve, 500));

    // Reconnect and receive QoS 2 message
    const client2 = new MQTTClient({ ...config.mqtt, clientId, clean: false });
    await client2.connect();

    await new Promise(resolve => setTimeout(resolve, 1000));

    const messages = client2.getMessages();
    if (messages.length !== 1) {
      throw new Error(`Expected 1 QoS 2 message, got ${messages.length}`);
    }

    await client2.disconnect();
  }

  async testMultipleSubscriptionsPersist() {
    const clientId = `test-multi-persist-${Date.now()}`;

    // Connect and subscribe to multiple topics
    const client1 = new MQTTClient({ ...config.mqtt, clientId, clean: false });
    await client1.connect();
    await client1.subscribe('test/session/multi/1', { qos: 1 });
    await client1.subscribe('test/session/multi/2', { qos: 1 });
    await client1.subscribe('test/session/multi/3', { qos: 1 });
    await new Promise(resolve => setTimeout(resolve, 100));
    await client1.disconnect();

    await new Promise(resolve => setTimeout(resolve, 500));

    // Publish to all topics while offline
    const publisher = new MQTTClient(config.mqtt);
    await publisher.connect();
    await publisher.publish('test/session/multi/1', 'Message 1', { qos: 1 });
    await publisher.publish('test/session/multi/2', 'Message 2', { qos: 1 });
    await publisher.publish('test/session/multi/3', 'Message 3', { qos: 1 });
    await publisher.disconnect();

    await new Promise(resolve => setTimeout(resolve, 500));

    // Reconnect and receive all messages
    const client2 = new MQTTClient({ ...config.mqtt, clientId, clean: false });
    await client2.connect();

    await new Promise(resolve => setTimeout(resolve, 1000));

    const messages = client2.getMessages();
    if (messages.length !== 3) {
      throw new Error(`Expected 3 messages from multiple persisted subscriptions, got ${messages.length}`);
    }

    await client2.disconnect();
  }

  getTests() {
    return this.tests;
  }
}

module.exports = SessionPersistenceTests;
