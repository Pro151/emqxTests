const MQTTClient = require('../../lib/mqtt-client');
const config = require('../../config/test-config');

class WillMessagesTests {
  constructor() {
    this.tests = [];
    this.registerTests();
  }

  registerTests() {
    this.tests = [
      {
        name: 'should deliver will message on unexpected disconnect',
        fn: this.testWillOnUnexpectedDisconnect.bind(this),
      },
      {
        name: 'should not deliver will message on graceful disconnect',
        fn: this.testNoWillOnGracefulDisconnect.bind(this),
      },
      {
        name: 'should deliver will message with QoS 2',
        fn: this.testWillQos2.bind(this),
      },
      {
        name: 'should deliver will message with retain flag',
        fn: this.testWillRetained.bind(this),
      },
    ];
  }

  async testWillOnUnexpectedDisconnect() {
    const subscriber = new MQTTClient(config.mqtt);
    await subscriber.connect();
    await subscriber.subscribe('test/will/unexpected', { qos: 1 });

    await new Promise(resolve => setTimeout(resolve, 100));

    // Create client with will message
    const clientWithWill = new MQTTClient({
      ...config.mqtt,
      will: {
        topic: 'test/will/unexpected',
        payload: 'Client disconnected unexpectedly',
        qos: 1,
        retain: false,
      },
    });

    await clientWithWill.connect();
    await new Promise(resolve => setTimeout(resolve, 100));

    // Force disconnect (simulate unexpected disconnect)
    clientWithWill.forceDisconnect();

    // Wait for will message
    await new Promise(resolve => setTimeout(resolve, 200));

    const messages = subscriber.getMessages();
    if (messages.length !== 1) {
      throw new Error(`Expected 1 will message, got ${messages.length}`);
    }

    if (messages[0].message !== 'Client disconnected unexpectedly') {
      throw new Error('Will message content mismatch');
    }

    await subscriber.disconnect();
  }

  async testNoWillOnGracefulDisconnect() {
    const subscriber = new MQTTClient(config.mqtt);
    await subscriber.connect();
    await subscriber.subscribe('test/will/graceful', { qos: 1 });

    await new Promise(resolve => setTimeout(resolve, 100));

    // Create client with will message
    const clientWithWill = new MQTTClient({
      ...config.mqtt,
      will: {
        topic: 'test/will/graceful',
        payload: 'This should not be sent',
        qos: 1,
        retain: false,
      },
    });

    await clientWithWill.connect();
    await new Promise(resolve => setTimeout(resolve, 100));

    // Graceful disconnect
    await clientWithWill.disconnect();

    // Wait and verify no will message
    await new Promise(resolve => setTimeout(resolve, 2000));

    const messages = subscriber.getMessages();
    if (messages.length !== 0) {
      throw new Error(`Expected 0 will messages on graceful disconnect, got ${messages.length}`);
    }

    await subscriber.disconnect();
  }

  async testWillQos2() {
    const subscriber = new MQTTClient(config.mqtt);
    await subscriber.connect();
    await subscriber.subscribe('test/will/qos2', { qos: 2 });

    await new Promise(resolve => setTimeout(resolve, 100));

    // Create client with QoS 2 will message
    const clientWithWill = new MQTTClient({
      ...config.mqtt,
      will: {
        topic: 'test/will/qos2',
        payload: 'QoS 2 will message',
        qos: 2,
        retain: false,
      },
    });

    await clientWithWill.connect();
    await new Promise(resolve => setTimeout(resolve, 100));

    // Force disconnect
    clientWithWill.forceDisconnect();

    // Wait for will message
    await new Promise(resolve => setTimeout(resolve, 200));

    const messages = subscriber.getMessages();
    if (messages.length !== 1) {
      throw new Error(`Expected 1 QoS 2 will message, got ${messages.length}`);
    }

    await subscriber.disconnect();
  }

  async testWillRetained() {
    // Create client with retained will message
    const clientWithWill = new MQTTClient({
      ...config.mqtt,
      will: {
        topic: 'test/will/retained',
        payload: 'Retained will message',
        qos: 1,
        retain: true,
      },
    });

    await clientWithWill.connect();
    await new Promise(resolve => setTimeout(resolve, 100));

    // Force disconnect to trigger will
    clientWithWill.forceDisconnect();

    // Wait for will to be published
    await new Promise(resolve => setTimeout(resolve, 500));

    // Subscribe and verify retained will message
    const subscriber = new MQTTClient(config.mqtt);
    await subscriber.connect();
    await subscriber.subscribe('test/will/retained', { qos: 1 });

    await new Promise(resolve => setTimeout(resolve, 500));

    const messages = subscriber.getMessages();
    if (messages.length !== 1) {
      throw new Error(`Expected 1 retained will message, got ${messages.length}`);
    }

    if (messages[0].message !== 'Retained will message') {
      throw new Error('Retained will message content mismatch');
    }

    // Clear retained message
    await subscriber.publish('test/will/retained', '', { retain: true });
    await subscriber.disconnect();
  }

  getTests() {
    return this.tests;
  }
}

module.exports = WillMessagesTests;
