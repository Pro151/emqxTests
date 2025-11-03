const MQTTClient = require('../../lib/mqtt-client');
const config = require('../../config/test-config');

class RetainedMessagesTests {
  constructor() {
    this.tests = [];
    this.registerTests();
  }

  registerTests() {
    this.tests = [
      {
        name: 'should publish and receive retained message',
        fn: this.testBasicRetained.bind(this),
      },
      {
        name: 'should clear retained message with empty payload',
        fn: this.testClearRetained.bind(this),
      },
      {
        name: 'should handle multiple retained messages on different topics',
        fn: this.testMultipleRetained.bind(this),
      },
      {
        name: 'should update retained message with new publish',
        fn: this.testUpdateRetained.bind(this),
      },
      {
        name: 'should deliver retained message with correct QoS',
        fn: this.testRetainedQos.bind(this),
      },
    ];
  }

  async testBasicRetained() {
    const publisher = new MQTTClient(config.mqtt);
    await publisher.connect();

    // Publish retained message
    await publisher.publish('test/retained/basic', 'Retained message', { retain: true });
    await publisher.disconnect();

    await new Promise(resolve => setTimeout(resolve, 500));

    // New subscriber should receive retained message
    const subscriber = new MQTTClient(config.mqtt);
    await subscriber.connect();
    await subscriber.subscribe('test/retained/basic', { qos: 0 });

    await new Promise(resolve => setTimeout(resolve, 500));

    const messages = subscriber.getMessages();
    if (messages.length !== 1) {
      throw new Error(`Expected 1 retained message, got ${messages.length}`);
    }

    if (messages[0].message !== 'Retained message') {
      throw new Error('Retained message content mismatch');
    }

    // Clear retained message
    await subscriber.publish('test/retained/basic', '', { retain: true });
    await subscriber.disconnect();
  }

  async testClearRetained() {
    const client = new MQTTClient(config.mqtt);
    await client.connect();

    // Publish retained message
    await client.publish('test/retained/clear', 'Will be cleared', { retain: true });
    await new Promise(resolve => setTimeout(resolve, 500));

    // Clear retained message with empty payload
    await client.publish('test/retained/clear', '', { retain: true });
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Subscribe and verify no retained message
    const subscriber = new MQTTClient(config.mqtt);
    await subscriber.connect();
    await subscriber.subscribe('test/retained/clear', { qos: 0 });

    await new Promise(resolve => setTimeout(resolve, 500));

    const messages = subscriber.getMessages();
    if (messages.length !== 0) {
      throw new Error(`Expected 0 messages after clearing retained, got ${messages.length}`);
    }

    await client.disconnect();
    await subscriber.disconnect();
  }

  async testMultipleRetained() {
    const publisher = new MQTTClient(config.mqtt);
    await publisher.connect();

    // Publish multiple retained messages
    await publisher.publish('test/retained/multi/1', 'Message 1', { retain: true });
    await publisher.publish('test/retained/multi/2', 'Message 2', { retain: true });
    await publisher.publish('test/retained/multi/3', 'Message 3', { retain: true });

    await publisher.disconnect();
    await new Promise(resolve => setTimeout(resolve, 500));

    // Subscribe to all topics
    const subscriber = new MQTTClient(config.mqtt);
    await subscriber.connect();
    await subscriber.subscribe('test/retained/multi/+', { qos: 0 });

    await new Promise(resolve => setTimeout(resolve, 500));

    const messages = subscriber.getMessages();
    if (messages.length !== 3) {
      throw new Error(`Expected 3 retained messages, got ${messages.length}`);
    }

    // Clear all retained messages
    await subscriber.publish('test/retained/multi/1', '', { retain: true });
    await subscriber.publish('test/retained/multi/2', '', { retain: true });
    await subscriber.publish('test/retained/multi/3', '', { retain: true });

    await subscriber.disconnect();
  }

  async testUpdateRetained() {
    const publisher = new MQTTClient(config.mqtt);
    await publisher.connect();

    // Publish initial retained message
    await publisher.publish('test/retained/update', 'Original', { retain: true });
    await new Promise(resolve => setTimeout(resolve, 500));

    // Update retained message
    await publisher.publish('test/retained/update', 'Updated', { retain: true });
    await publisher.disconnect();

    await new Promise(resolve => setTimeout(resolve, 500));

    // Subscribe and verify updated message
    const subscriber = new MQTTClient(config.mqtt);
    await subscriber.connect();
    await subscriber.subscribe('test/retained/update', { qos: 0 });

    await new Promise(resolve => setTimeout(resolve, 500));

    const messages = subscriber.getMessages();
    if (messages.length !== 1) {
      throw new Error(`Expected 1 retained message, got ${messages.length}`);
    }

    if (messages[0].message !== 'Updated') {
      throw new Error(`Expected 'Updated', got '${messages[0].message}'`);
    }

    // Clear retained message
    await subscriber.publish('test/retained/update', '', { retain: true });
    await subscriber.disconnect();
  }

  async testRetainedQos() {
    const publisher = new MQTTClient(config.mqtt);
    await publisher.connect();

    // Publish retained message with QoS 2
    await publisher.publish('test/retained/qos', 'QoS 2 retained', { qos: 2, retain: true });
    await publisher.disconnect();

    await new Promise(resolve => setTimeout(resolve, 500));

    // Subscribe and verify retained message
    const subscriber = new MQTTClient(config.mqtt);
    await subscriber.connect();
    await subscriber.subscribe('test/retained/qos', { qos: 2 });

    await new Promise(resolve => setTimeout(resolve, 500));

    const messages = subscriber.getMessages();
    if (messages.length !== 1) {
      throw new Error(`Expected 1 retained message, got ${messages.length}`);
    }

    // Clear retained message
    await subscriber.publish('test/retained/qos', '', { retain: true });
    await subscriber.disconnect();
  }

  getTests() {
    return this.tests;
  }
}

module.exports = RetainedMessagesTests;
