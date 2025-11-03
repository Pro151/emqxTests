const MQTTClient = require('../../lib/mqtt-client');
const config = require('../../config/test-config');

class ErrorHandlingTests {
  constructor() {
    this.tests = [];
    this.registerTests();
  }

  registerTests() {
    this.tests = [
      {
        name: 'should reject empty topic',
        fn: this.testEmptyTopic.bind(this),
      },
      {
        name: 'should reject topic with null character',
        fn: this.testNullCharacterInTopic.bind(this),
      },
      {
        name: 'should reject wildcard in publish topic',
        fn: this.testWildcardInPublish.bind(this),
      },
      {
        name: 'should reject # wildcard not at end of subscription',
        fn: this.testHashWildcardNotAtEnd.bind(this),
      },
      {
        name: 'should handle invalid QoS level gracefully',
        fn: this.testInvalidQoS.bind(this),
      },
      {
        name: 'should handle negative QoS value',
        fn: this.testNegativeQoS.bind(this),
      },
      {
        name: 'should handle connection to invalid broker',
        fn: this.testInvalidBroker.bind(this),
      },
      {
        name: 'should handle connection timeout',
        fn: this.testConnectionTimeout.bind(this),
      },
      {
        name: 'should handle publish on disconnected client',
        fn: this.testPublishDisconnected.bind(this),
      },
      {
        name: 'should handle subscribe on disconnected client',
        fn: this.testSubscribeDisconnected.bind(this),
      },
      {
        name: 'should handle large payload',
        fn: this.testLargePayload.bind(this),
      },
      {
        name: 'should handle empty payload',
        fn: this.testEmptyPayload.bind(this),
      },
      {
        name: 'should handle very long topic',
        fn: this.testVeryLongTopic.bind(this),
      },
      {
        name: 'should handle subscription to invalid topic filter',
        fn: this.testInvalidTopicFilter.bind(this),
      },
      {
        name: 'should handle rapid connect/disconnect cycles',
        fn: this.testRapidConnectDisconnect.bind(this),
      },
      {
        name: 'should handle very long client ID',
        fn: this.testVeryLongClientId.bind(this),
      },
      {
        name: 'should handle special characters in client ID',
        fn: this.testSpecialCharsClientId.bind(this),
      },
    ];
  }

  async testEmptyTopic() {
    const client = new MQTTClient(config.mqtt);
    await client.connect();

    try {
      await client.publish('', 'message', { qos: 0 });
      throw new Error('Should have rejected empty topic');
    } catch (err) {
      // Expected to fail
      if (err.message.includes('Should have rejected')) {
        throw err;
      }
    }

    await client.disconnect();
  }

  async testNullCharacterInTopic() {
    const client = new MQTTClient(config.mqtt);
    await client.connect();

    try {
      await client.publish('test/null\x00char', 'message', { qos: 0 });
      throw new Error('Should have rejected topic with null character');
    } catch (err) {
      if (err.message.includes('Should have rejected')) {
        throw err;
      }
    }

    await client.disconnect();
  }

  async testWildcardInPublish() {
    const client = new MQTTClient(config.mqtt);
    await client.connect();

    try {
      await client.publish('test/+/wildcard', 'message', { qos: 0 });
      throw new Error('Should have rejected wildcard in publish topic');
    } catch (err) {
      if (err.message.includes('Should have rejected')) {
        throw err;
      }
    }

    await client.disconnect();
  }

  async testHashWildcardNotAtEnd() {
    const client = new MQTTClient(config.mqtt);
    await client.connect();

    try {
      await client.subscribe('test/#/invalid', { qos: 0 });
      throw new Error('Should have rejected # not at end');
    } catch (err) {
      if (err.message.includes('Should have rejected')) {
        throw err;
      }
    }

    await client.disconnect();
  }

  async testInvalidQoS() {
    const client = new MQTTClient(config.mqtt);
    await client.connect();

    try {
      await client.publish('test/qos', 'message', { qos: 3 });
      throw new Error('Should have rejected invalid QoS level');
    } catch (err) {
      if (err.message.includes('Should have rejected')) {
        throw err;
      }
    }

    await client.disconnect();
  }

  async testNegativeQoS() {
    const client = new MQTTClient(config.mqtt);
    await client.connect();

    try {
      await client.publish('test/qos', 'message', { qos: -1 });
      throw new Error('Should have rejected negative QoS');
    } catch (err) {
      if (err.message.includes('Should have rejected')) {
        throw err;
      }
    }

    await client.disconnect();
  }

  async testInvalidBroker() {
    const client = new MQTTClient({
      ...config.mqtt,
      host: 'invalid.broker.that.does.not.exist',
      port: 1883,
      connectTimeout: 3000,
    });

    try {
      await client.connect();
      throw new Error('Should have failed to connect to invalid broker');
    } catch (err) {
      if (err.message.includes('Should have failed')) {
        throw err;
      }
      // Expected to fail
    }
  }

  async testConnectionTimeout() {
    const client = new MQTTClient({
      ...config.mqtt,
      host: '192.0.2.1', // Non-routable IP
      connectTimeout: 2000,
    });

    try {
      await client.connect();
      throw new Error('Should have timed out');
    } catch (err) {
      if (err.message.includes('Should have timed out')) {
        throw err;
      }
      // Expected to timeout
    }
  }

  async testPublishDisconnected() {
    const client = new MQTTClient(config.mqtt);

    try {
      await client.publish('test/disconnected', 'message', { qos: 0 });
      throw new Error('Should have failed to publish while disconnected');
    } catch (err) {
      if (err.message.includes('Should have failed')) {
        throw err;
      }
      // Expected to fail
    }
  }

  async testSubscribeDisconnected() {
    const client = new MQTTClient(config.mqtt);

    try {
      await client.subscribe('test/disconnected', { qos: 0 });
      throw new Error('Should have failed to subscribe while disconnected');
    } catch (err) {
      if (err.message.includes('Should have failed')) {
        throw err;
      }
      // Expected to fail
    }
  }

  async testLargePayload() {
    const client = new MQTTClient(config.mqtt);
    await client.connect();

    // Create a large payload (1MB)
    const largePayload = 'A'.repeat(1024 * 1024);

    await client.publish('test/large', largePayload, { qos: 0 });

    await client.disconnect();
  }

  async testEmptyPayload() {
    const publisher = new MQTTClient(config.mqtt);
    const subscriber = new MQTTClient(config.mqtt);

    await publisher.connect();
    await subscriber.connect();

    await subscriber.subscribe('test/empty', { qos: 0 });
    await new Promise(resolve => setTimeout(resolve, 100));

    await publisher.publish('test/empty', '', { qos: 0 });

    await new Promise(resolve => setTimeout(resolve, 200));

    const messages = subscriber.getMessages();
    if (messages.length !== 1) {
      throw new Error('Empty payload should be delivered');
    }

    await publisher.disconnect();
    await subscriber.disconnect();
  }

  async testVeryLongTopic() {
    const client = new MQTTClient(config.mqtt);
    await client.connect();

    // Create a very long topic (but within MQTT limits)
    const longTopic = 'test/' + 'a'.repeat(1000);

    await client.publish(longTopic, 'message', { qos: 0 });

    await client.disconnect();
  }

  async testInvalidTopicFilter() {
    const client = new MQTTClient(config.mqtt);
    await client.connect();

    try {
      await client.subscribe('test/+#/invalid', { qos: 0 });
      throw new Error('Should have rejected invalid topic filter');
    } catch (err) {
      if (err.message.includes('Should have rejected')) {
        throw err;
      }
      // Expected to fail
    }

    await client.disconnect();
  }

  async testRapidConnectDisconnect() {
    const client = new MQTTClient(config.mqtt);

    for (let i = 0; i < 5; i++) {
      await client.connect();
      await new Promise(resolve => setTimeout(resolve, 10));
      await client.disconnect();
      await new Promise(resolve => setTimeout(resolve, 10));
    }
  }

  async testVeryLongClientId() {
    // Create a long client ID (but within limits)
    const longClientId = 'client-' + 'a'.repeat(100);

    const client = new MQTTClient({
      ...config.mqtt,
      clientId: longClientId,
    });

    await client.connect();
    await client.disconnect();
  }

  async testSpecialCharsClientId() {
    const specialClientId = `client-${Date.now()}-!@#$%`;

    const client = new MQTTClient({
      ...config.mqtt,
      clientId: specialClientId,
    });

    await client.connect();
    await client.disconnect();
  }

  getTests() {
    return this.tests;
  }
}

module.exports = ErrorHandlingTests;
