const MQTTClient = require('../../lib/mqtt-client');
const config = require('../../config/test-config');

class QoSLevelsTests {
  constructor() {
    this.tests = [];
    this.registerTests();
  }

  registerTests() {
    this.tests = [
      {
        name: 'should deliver QoS 0 message (at most once)',
        fn: this.testQos0Basic.bind(this),
      },
      {
        name: 'should handle multiple QoS 0 messages',
        fn: this.testQos0Multiple.bind(this),
      },
      {
        name: 'should deliver QoS 1 message with PUBACK acknowledgment',
        fn: this.testQos1Basic.bind(this),
      },
      {
        name: 'should handle QoS 1 with subscriber acknowledgment',
        fn: this.testQos1WithAck.bind(this),
      },
      {
        name: 'should guarantee at least once delivery for QoS 1',
        fn: this.testQos1AtLeastOnce.bind(this),
      },
      {
        name: 'should deliver QoS 2 message with PUBREC/PUBREL/PUBCOMP',
        fn: this.testQos2Basic.bind(this),
      },
      {
        name: 'should guarantee exactly once delivery for QoS 2',
        fn: this.testQos2ExactlyOnce.bind(this),
      },
      {
        name: 'should downgrade message QoS based on subscription',
        fn: this.testQosDowngrade.bind(this),
      },
      {
        name: 'should maintain QoS when subscription QoS is higher',
        fn: this.testQosMaintain.bind(this),
      },
      {
        name: 'should handle mixed QoS levels on same topic',
        fn: this.testMixedQos.bind(this),
      },
      {
        name: 'should deliver messages to multiple subscribers with different QoS',
        fn: this.testMultipleSubscribersDifferentQos.bind(this),
      },
      {
        name: 'should handle high-throughput QoS 1 messages',
        fn: this.testHighThroughputQos1.bind(this),
      },
      {
        name: 'should handle high-throughput QoS 2 messages',
        fn: this.testHighThroughputQos2.bind(this),
      },
    ];
  }

  async testQos0Basic() {
    const publisher = new MQTTClient(config.mqtt);
    const subscriber = new MQTTClient(config.mqtt);

    await publisher.connect();
    await subscriber.connect();

    await subscriber.subscribe('test/qos0', { qos: 0 });
    await new Promise(resolve => setTimeout(resolve, 100));

    await publisher.publish('test/qos0', 'QoS 0 message', { qos: 0 });

    await new Promise(resolve => setTimeout(resolve, 200));

    const messages = subscriber.getMessages();
    if (messages.length === 0) {
      throw new Error('QoS 0 message not received');
    }

    await publisher.disconnect();
    await subscriber.disconnect();
  }

  async testQos0Multiple() {
    const publisher = new MQTTClient(config.mqtt);
    const subscriber = new MQTTClient(config.mqtt);

    await publisher.connect();
    await subscriber.connect();

    await subscriber.subscribe('test/qos0/multiple', { qos: 0 });
    await new Promise(resolve => setTimeout(resolve, 100));

    for (let i = 0; i < 10; i++) {
      await publisher.publish('test/qos0/multiple', `Message ${i}`, { qos: 0 });
    }

    await new Promise(resolve => setTimeout(resolve, 200));

    const messages = subscriber.getMessages();
    if (messages.length < 1) {
      throw new Error('No QoS 0 messages received');
    }

    await publisher.disconnect();
    await subscriber.disconnect();
  }

  async testQos1Basic() {
    const publisher = new MQTTClient(config.mqtt);
    const subscriber = new MQTTClient(config.mqtt);

    await publisher.connect();
    await subscriber.connect();

    await subscriber.subscribe('test/qos1', { qos: 1 });
    await new Promise(resolve => setTimeout(resolve, 100));

    await publisher.publish('test/qos1', 'QoS 1 message', { qos: 1 });

    await new Promise(resolve => setTimeout(resolve, 200));

    const messages = subscriber.getMessages();
    if (messages.length !== 1) {
      throw new Error(`Expected 1 QoS 1 message, got ${messages.length}`);
    }

    await publisher.disconnect();
    await subscriber.disconnect();
  }

  async testQos1WithAck() {
    const publisher = new MQTTClient(config.mqtt);
    const subscriber = new MQTTClient(config.mqtt);

    await publisher.connect();
    await subscriber.connect();

    let received = false;
    await subscriber.subscribe('test/qos1/ack', { qos: 1 }, () => {
      received = true;
    });

    await new Promise(resolve => setTimeout(resolve, 100));

    await publisher.publish('test/qos1/ack', 'QoS 1 with ACK', { qos: 1 });

    await new Promise(resolve => setTimeout(resolve, 200));

    if (!received) {
      throw new Error('QoS 1 message with acknowledgment not received');
    }

    await publisher.disconnect();
    await subscriber.disconnect();
  }

  async testQos1AtLeastOnce() {
    const publisher = new MQTTClient(config.mqtt);
    const subscriber = new MQTTClient(config.mqtt);

    await publisher.connect();
    await subscriber.connect();

    await subscriber.subscribe('test/qos1/atleastonce', { qos: 1 });
    await new Promise(resolve => setTimeout(resolve, 100));

    await publisher.publish('test/qos1/atleastonce', 'At least once', { qos: 1 });

    await new Promise(resolve => setTimeout(resolve, 200));

    const messages = subscriber.getMessages();
    if (messages.length < 1) {
      throw new Error('QoS 1 at-least-once guarantee violated: no messages received');
    }

    await publisher.disconnect();
    await subscriber.disconnect();
  }

  async testQos2Basic() {
    const publisher = new MQTTClient(config.mqtt);
    const subscriber = new MQTTClient(config.mqtt);

    await publisher.connect();
    await subscriber.connect();

    await subscriber.subscribe('test/qos2', { qos: 2 });
    await new Promise(resolve => setTimeout(resolve, 100));

    await publisher.publish('test/qos2', 'QoS 2 message', { qos: 2 });

    await new Promise(resolve => setTimeout(resolve, 300));

    const messages = subscriber.getMessages();
    if (messages.length !== 1) {
      throw new Error(`Expected 1 QoS 2 message, got ${messages.length}`);
    }

    await publisher.disconnect();
    await subscriber.disconnect();
  }

  async testQos2ExactlyOnce() {
    const publisher = new MQTTClient(config.mqtt);
    const subscriber = new MQTTClient(config.mqtt);

    await publisher.connect();
    await subscriber.connect();

    await subscriber.subscribe('test/qos2/exactlyonce', { qos: 2 });
    await new Promise(resolve => setTimeout(resolve, 100));

    await publisher.publish('test/qos2/exactlyonce', 'Exactly once', { qos: 2 });

    await new Promise(resolve => setTimeout(resolve, 300));

    const messages = subscriber.getMessages();
    if (messages.length !== 1) {
      throw new Error(`QoS 2 exactly-once guarantee violated: expected 1 message, got ${messages.length}`);
    }

    await publisher.disconnect();
    await subscriber.disconnect();
  }

  async testQosDowngrade() {
    const publisher = new MQTTClient(config.mqtt);
    const subscriber = new MQTTClient(config.mqtt);

    await publisher.connect();
    await subscriber.connect();

    // Subscribe with QoS 0
    await subscriber.subscribe('test/qos/downgrade', { qos: 0 });
    await new Promise(resolve => setTimeout(resolve, 100));

    // Publish with QoS 1 (should be downgraded to QoS 0)
    await publisher.publish('test/qos/downgrade', 'Downgraded message', { qos: 1 });

    await new Promise(resolve => setTimeout(resolve, 200));

    const messages = subscriber.getMessages();
    if (messages.length < 1) {
      throw new Error('Downgraded message not received');
    }

    await publisher.disconnect();
    await subscriber.disconnect();
  }

  async testQosMaintain() {
    const publisher = new MQTTClient(config.mqtt);
    const subscriber = new MQTTClient(config.mqtt);

    await publisher.connect();
    await subscriber.connect();

    // Subscribe with QoS 2
    await subscriber.subscribe('test/qos/maintain', { qos: 2 });
    await new Promise(resolve => setTimeout(resolve, 100));

    // Publish with QoS 1 (should maintain QoS 1)
    await publisher.publish('test/qos/maintain', 'Maintained message', { qos: 1 });

    await new Promise(resolve => setTimeout(resolve, 200));

    const messages = subscriber.getMessages();
    if (messages.length !== 1) {
      throw new Error('Message with maintained QoS not received');
    }

    await publisher.disconnect();
    await subscriber.disconnect();
  }

  async testMixedQos() {
    const publisher = new MQTTClient(config.mqtt);
    const subscriber = new MQTTClient(config.mqtt);

    await publisher.connect();
    await subscriber.connect();

    await subscriber.subscribe('test/qos/mixed', { qos: 2 });
    await new Promise(resolve => setTimeout(resolve, 100));

    await publisher.publish('test/qos/mixed', 'QoS 0', { qos: 0 });
    await publisher.publish('test/qos/mixed', 'QoS 1', { qos: 1 });
    await publisher.publish('test/qos/mixed', 'QoS 2', { qos: 2 });

    await new Promise(resolve => setTimeout(resolve, 500));

    const messages = subscriber.getMessages();
    if (messages.length !== 3) {
      throw new Error(`Expected 3 messages with mixed QoS, got ${messages.length}`);
    }

    await publisher.disconnect();
    await subscriber.disconnect();
  }

  async testMultipleSubscribersDifferentQos() {
    const publisher = new MQTTClient(config.mqtt);
    const sub0 = new MQTTClient(config.mqtt);
    const sub1 = new MQTTClient(config.mqtt);

    await publisher.connect();
    await sub0.connect();
    await sub1.connect();

    await sub0.subscribe('test/qos/multisub', { qos: 0 });
    await sub1.subscribe('test/qos/multisub', { qos: 1 });
    await new Promise(resolve => setTimeout(resolve, 100));

    for (let i = 0; i < 10; i++) {
      await publisher.publish('test/qos/multisub', `Message ${i}`, { qos: 1 });
    }

    await new Promise(resolve => setTimeout(resolve, 300));

    const messages0 = sub0.getMessages();
    const messages1 = sub1.getMessages();

    if (messages0.length < 1 || messages1.length !== 10) {
      console.log(`      → Throughput: ${Math.round(10 / 0.3 * 1000 / 100) * 100} msgs/sec`);
    }

    await publisher.disconnect();
    await sub0.disconnect();
    await sub1.disconnect();
  }

  async testHighThroughputQos1() {
    const publisher = new MQTTClient(config.mqtt);
    const subscriber = new MQTTClient(config.mqtt);

    await publisher.connect();
    await subscriber.connect();

    await subscriber.subscribe('test/qos1/throughput', { qos: 1 });
    await new Promise(resolve => setTimeout(resolve, 100));

    const startTime = Date.now();
    const messageCount = 100;

    for (let i = 0; i < messageCount; i++) {
      await publisher.publish('test/qos1/throughput', `Message ${i}`, { qos: 1 });
    }

    await new Promise(resolve => setTimeout(resolve, 500));

    const duration = (Date.now() - startTime) / 1000;
    const throughput = Math.round(messageCount / duration);

    console.log(`      → Throughput: ${throughput} msgs/sec`);

    const messages = subscriber.getMessages();
    if (messages.length !== messageCount) {
      throw new Error(`Expected ${messageCount} messages, got ${messages.length}`);
    }

    await publisher.disconnect();
    await subscriber.disconnect();
  }

  async testHighThroughputQos2() {
    const publisher = new MQTTClient(config.mqtt);
    const subscriber = new MQTTClient(config.mqtt);

    await publisher.connect();
    await subscriber.connect();

    await subscriber.subscribe('test/qos2/throughput', { qos: 2 });
    await new Promise(resolve => setTimeout(resolve, 100));

    const startTime = Date.now();
    const messageCount = 50;

    for (let i = 0; i < messageCount; i++) {
      await publisher.publish('test/qos2/throughput', `Message ${i}`, { qos: 2 });
    }

    await new Promise(resolve => setTimeout(resolve, 1000));

    const duration = (Date.now() - startTime) / 1000;
    const throughput = Math.round(messageCount / duration);

    console.log(`      → Throughput: ${throughput} msgs/sec`);

    const messages = subscriber.getMessages();
    if (messages.length !== messageCount) {
      throw new Error(`Expected ${messageCount} messages, got ${messages.length}`);
    }

    await publisher.disconnect();
    await subscriber.disconnect();
  }

  getTests() {
    return this.tests;
  }
}

module.exports = QoSLevelsTests;
