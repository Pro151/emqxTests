const MQTTClient = require('../../lib/mqtt-client');
const config = require('../../config/test-config');

class TopicWildcardsTests {
  constructor() {
    this.tests = [];
    this.registerTests();
  }

  registerTests() {
    this.tests = [
      {
        name: 'should match topics with single-level wildcard (+)',
        fn: this.testSingleLevelWildcard.bind(this),
      },
      {
        name: 'should not match topics with wrong structure for single-level wildcard',
        fn: this.testSingleLevelWildcardNoMatch.bind(this),
      },
      {
        name: 'should match all topics under prefix with multi-level wildcard (#)',
        fn: this.testMultiLevelWildcard.bind(this),
      },
      {
        name: 'should match root level with # wildcard',
        fn: this.testRootLevelWildcard.bind(this),
      },
      {
        name: 'should handle combination of + and # wildcards',
        fn: this.testCombinedWildcards.bind(this),
      },
      {
        name: 'should handle multiple + wildcards in subscription',
        fn: this.testMultiplePlusWildcards.bind(this),
      },
      {
        name: 'should handle overlapping wildcard subscriptions',
        fn: this.testOverlappingWildcards.bind(this),
      },
      {
        name: 'should not match $SYS topics with # wildcard',
        fn: this.testSysTopicsNotMatched.bind(this),
      },
      {
        name: 'should handle high volume with wildcard subscriptions',
        fn: this.testHighVolumeWildcards.bind(this),
      },
    ];
  }

  async testSingleLevelWildcard() {
    const subscriber = new MQTTClient(config.mqtt);
    const publisher = new MQTTClient(config.mqtt);

    await subscriber.connect();
    await publisher.connect();

    await subscriber.subscribe('test/wildcard/+/data', { qos: 0 });
    await new Promise(resolve => setTimeout(resolve, 100));

    await publisher.publish('test/wildcard/sensor1/data', 'Sensor 1', { qos: 0 });
    await publisher.publish('test/wildcard/sensor2/data', 'Sensor 2', { qos: 0 });
    await publisher.publish('test/wildcard/sensor3/data', 'Sensor 3', { qos: 0 });

    await new Promise(resolve => setTimeout(resolve, 200));

    const messages = subscriber.getMessages();
    if (messages.length !== 3) {
      throw new Error(`Expected 3 messages with + wildcard, got ${messages.length}`);
    }

    await subscriber.disconnect();
    await publisher.disconnect();
  }

  async testSingleLevelWildcardNoMatch() {
    const subscriber = new MQTTClient(config.mqtt);
    const publisher = new MQTTClient(config.mqtt);

    await subscriber.connect();
    await publisher.connect();

    await subscriber.subscribe('test/wildcard/+/data', { qos: 0 });
    await new Promise(resolve => setTimeout(resolve, 100));

    // This should not match (too many levels)
    await publisher.publish('test/wildcard/sensor1/extra/data', 'Should not match', { qos: 0 });

    await new Promise(resolve => setTimeout(resolve, 4500));

    const messages = subscriber.getMessages();
    if (messages.length !== 0) {
      throw new Error(`Expected 0 messages for non-matching topic, got ${messages.length}`);
    }

    await subscriber.disconnect();
    await publisher.disconnect();
  }

  async testMultiLevelWildcard() {
    const subscriber = new MQTTClient(config.mqtt);
    const publisher = new MQTTClient(config.mqtt);

    await subscriber.connect();
    await publisher.connect();

    await subscriber.subscribe('test/wildcard/multi/#', { qos: 0 });
    await new Promise(resolve => setTimeout(resolve, 100));

    await publisher.publish('test/wildcard/multi/a', 'A', { qos: 0 });
    await publisher.publish('test/wildcard/multi/a/b', 'AB', { qos: 0 });
    await publisher.publish('test/wildcard/multi/a/b/c', 'ABC', { qos: 0 });

    await new Promise(resolve => setTimeout(resolve, 200));

    const messages = subscriber.getMessages();
    if (messages.length !== 3) {
      throw new Error(`Expected 3 messages with # wildcard, got ${messages.length}`);
    }

    await subscriber.disconnect();
    await publisher.disconnect();
  }

  async testRootLevelWildcard() {
    const subscriber = new MQTTClient(config.mqtt);
    const publisher = new MQTTClient(config.mqtt);

    await subscriber.connect();
    await publisher.connect();

    await subscriber.subscribe('test/root/#', { qos: 0 });
    await new Promise(resolve => setTimeout(resolve, 100));

    await publisher.publish('test/root/a', 'A', { qos: 0 });
    await publisher.publish('test/root/b', 'B', { qos: 0 });
    await publisher.publish('test/root/c/d', 'CD', { qos: 0 });

    await new Promise(resolve => setTimeout(resolve, 200));

    const messages = subscriber.getMessages();
    if (messages.length !== 3) {
      throw new Error(`Expected 3 messages with root # wildcard, got ${messages.length}`);
    }

    await subscriber.disconnect();
    await publisher.disconnect();
  }

  async testCombinedWildcards() {
    const subscriber = new MQTTClient(config.mqtt);
    const publisher = new MQTTClient(config.mqtt);

    await subscriber.connect();
    await publisher.connect();

    await subscriber.subscribe('test/combined/+/sensors/#', { qos: 0 });
    await new Promise(resolve => setTimeout(resolve, 100));

    await publisher.publish('test/combined/room1/sensors/temp', 'Temp', { qos: 0 });
    await publisher.publish('test/combined/room2/sensors/humidity', 'Humidity', { qos: 0 });
    await publisher.publish('test/combined/room3/sensors/pressure/value', 'Pressure', { qos: 0 });

    await new Promise(resolve => setTimeout(resolve, 200));

    const messages = subscriber.getMessages();
    if (messages.length !== 3) {
      throw new Error(`Expected 3 messages with combined wildcards, got ${messages.length}`);
    }

    await subscriber.disconnect();
    await publisher.disconnect();
  }

  async testMultiplePlusWildcards() {
    const subscriber = new MQTTClient(config.mqtt);
    const publisher = new MQTTClient(config.mqtt);

    await subscriber.connect();
    await publisher.connect();

    await subscriber.subscribe('test/+/+/data', { qos: 0 });
    await new Promise(resolve => setTimeout(resolve, 100));

    await publisher.publish('test/a/b/data', 'AB', { qos: 0 });
    await publisher.publish('test/c/d/data', 'CD', { qos: 0 });

    await new Promise(resolve => setTimeout(resolve, 200));

    const messages = subscriber.getMessages();
    if (messages.length !== 2) {
      throw new Error(`Expected 2 messages with multiple + wildcards, got ${messages.length}`);
    }

    await subscriber.disconnect();
    await publisher.disconnect();
  }

  async testOverlappingWildcards() {
    const subscriber = new MQTTClient(config.mqtt);
    const publisher = new MQTTClient(config.mqtt);

    await subscriber.connect();
    await publisher.connect();

    // Subscribe with multiple overlapping wildcards
    await subscriber.subscribe('test/overlap/#', { qos: 0 });
    await subscriber.subscribe('test/overlap/+/data', { qos: 0 });

    await new Promise(resolve => setTimeout(resolve, 100));

    await publisher.publish('test/overlap/sensor1/data', 'Data', { qos: 0 });

    await new Promise(resolve => setTimeout(resolve, 200));

    const messages = subscriber.getMessages();
    // Should receive message twice (once from each subscription)
    if (messages.length !== 2) {
      throw new Error(`Expected 2 messages from overlapping wildcards, got ${messages.length}`);
    }

    await subscriber.disconnect();
    await publisher.disconnect();
  }

  async testSysTopicsNotMatched() {
    const subscriber = new MQTTClient(config.mqtt);
    const publisher = new MQTTClient(config.mqtt);

    await subscriber.connect();
    await publisher.connect();

    await subscriber.subscribe('#', { qos: 0 });
    await new Promise(resolve => setTimeout(resolve, 100));

    // Publish to regular topic
    await publisher.publish('test/sys/regular', 'Regular', { qos: 0 });

    await new Promise(resolve => setTimeout(resolve, 200));

    const messages = subscriber.getMessages();

    // Verify $SYS topics were not matched
    const sysMessages = messages.filter(m => m.topic.startsWith('$SYS'));
    if (sysMessages.length > 0) {
      throw new Error(`$SYS topics should not match # wildcard, got ${sysMessages.length}`);
    }

    await subscriber.disconnect();
    await publisher.disconnect();
  }

  async testHighVolumeWildcards() {
    const subscriber = new MQTTClient(config.mqtt);
    const publisher = new MQTTClient(config.mqtt);

    await subscriber.connect();
    await publisher.connect();

    await subscriber.subscribe('test/highvolume/+/data', { qos: 0 });
    await new Promise(resolve => setTimeout(resolve, 100));

    for (let i = 0; i < 20; i++) {
      await publisher.publish(`test/highvolume/sensor${i}/data`, `Data ${i}`, { qos: 0 });
    }

    await new Promise(resolve => setTimeout(resolve, 300));

    const messages = subscriber.getMessages();
    if (messages.length < 15) {
      throw new Error(`Expected at least 15 messages with high volume wildcards, got ${messages.length}`);
    }

    await subscriber.disconnect();
    await publisher.disconnect();
  }

  getTests() {
    return this.tests;
  }
}

module.exports = TopicWildcardsTests;
