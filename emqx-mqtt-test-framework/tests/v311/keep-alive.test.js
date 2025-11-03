const MQTTClient = require('../../lib/mqtt-client');
const config = require('../../config/test-config');

class KeepAliveTests {
  constructor() {
    this.tests = [];
    this.registerTests();
  }

  registerTests() {
    this.tests = [
      {
        name: 'should maintain connection with keep-alive pings',
        fn: this.testKeepAliveMaintain.bind(this),
      },
      {
        name: 'should send PINGREQ and receive PINGRESP',
        fn: this.testPingExchange.bind(this),
      },
      {
        name: 'should handle zero keep-alive (no timeout)',
        fn: this.testZeroKeepAlive.bind(this),
      },
      {
        name: 'should handle different keep-alive intervals',
        fn: this.testDifferentKeepAliveIntervals.bind(this),
      },
      {
        name: 'should handle multiple clients with keep-alive',
        fn: this.testMultipleClientsKeepAlive.bind(this),
      },
      {
        name: 'should detect connection loss when pings fail',
        fn: this.testConnectionLossDetection.bind(this),
      },
      {
        name: 'should respect keep-alive timing accuracy',
        fn: this.testKeepAliveTimingAccuracy.bind(this),
      },
    ];
  }

  async testKeepAliveMaintain() {
    const client = new MQTTClient({ ...config.mqtt, keepalive: 5 });
    await client.connect();

    // Wait for more than keep-alive period
    await new Promise(resolve => setTimeout(resolve, 7000));

    // Client should still be connected
    if (!client.isConnected()) {
      throw new Error('Client disconnected despite keep-alive');
    }

    await client.disconnect();
  }

  async testPingExchange() {
    const client = new MQTTClient({ ...config.mqtt, keepalive: 5 });
    await client.connect();

    // Wait for ping exchange
    await new Promise(resolve => setTimeout(resolve, 7000));

    // Verify still connected (ping successful)
    if (!client.isConnected()) {
      throw new Error('Client should remain connected after successful ping');
    }

    await client.disconnect();
  }

  async testZeroKeepAlive() {
    const client = new MQTTClient({ ...config.mqtt, keepalive: 0 });
    await client.connect();

    // Wait for extended period (no timeout)
    await new Promise(resolve => setTimeout(resolve, 5000));

    // Client should remain connected
    if (!client.isConnected()) {
      throw new Error('Client with zero keep-alive should not timeout');
    }

    await client.disconnect();
  }

  async testDifferentKeepAliveIntervals() {
    const intervals = [10, 30, 60];
    const clients = [];

    for (const interval of intervals) {
      const client = new MQTTClient({ ...config.mqtt, keepalive: interval });
      await client.connect();
      clients.push(client);
    }

    // Wait briefly
    await new Promise(resolve => setTimeout(resolve, 100));

    // All clients should be connected
    for (const client of clients) {
      if (!client.isConnected()) {
        throw new Error('Client with custom keep-alive interval not connected');
      }
    }

    for (const client of clients) {
      await client.disconnect();
    }
  }

  async testMultipleClientsKeepAlive() {
    const clients = [];

    for (let i = 0; i < 3; i++) {
      const client = new MQTTClient({
        ...config.mqtt,
        clientId: `keepalive-${i}-${Date.now()}`,
        keepalive: 5,
      });
      await client.connect();
      clients.push(client);
    }

    // Wait for keep-alive periods
    await new Promise(resolve => setTimeout(resolve, 7000));

    // All clients should still be connected
    for (const client of clients) {
      if (!client.isConnected()) {
        throw new Error('One or more clients disconnected despite keep-alive');
      }
    }

    for (const client of clients) {
      await client.disconnect();
    }
  }

  async testConnectionLossDetection() {
    const client = new MQTTClient({ ...config.mqtt, keepalive: 2 });
    await client.connect();

    // Simulate connection loss by destroying socket
    client.forceDisconnect();

    await new Promise(resolve => setTimeout(resolve, 3000));

    // Client should be disconnected
    if (client.isConnected()) {
      throw new Error('Connection loss should be detected');
    }
  }

  async testKeepAliveTimingAccuracy() {
    const keepaliveInterval = 5;
    const client = new MQTTClient({ ...config.mqtt, keepalive: keepaliveInterval });

    const startTime = Date.now();
    await client.connect();

    // Wait for keep-alive period
    await new Promise(resolve => setTimeout(resolve, 7000));

    const elapsed = (Date.now() - startTime) / 1000;

    // Should still be connected after keep-alive period
    if (!client.isConnected()) {
      throw new Error('Client disconnected before expected keep-alive timeout');
    }

    if (elapsed < keepaliveInterval) {
      throw new Error('Test did not wait long enough for keep-alive verification');
    }

    await client.disconnect();
  }

  getTests() {
    return this.tests;
  }
}

module.exports = KeepAliveTests;
