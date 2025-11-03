const MQTTClient = require('../../lib/mqtt-client');
const config = require('../../config/test-config');

class ConnectionLifecycleTests {
  constructor() {
    this.tests = [];
    this.registerTests();
  }

  registerTests() {
    this.tests = [
      {
        name: 'should successfully connect to broker and receive CONNACK',
        fn: this.testBasicConnection.bind(this),
      },
      {
        name: 'should connect using MQTT v3.1.1 protocol version',
        fn: this.testProtocolVersion.bind(this),
      },
      {
        name: 'should handle clean session flag correctly',
        fn: this.testCleanSession.bind(this),
      },
      {
        name: 'should handle persistent session flag correctly',
        fn: this.testPersistentSession.bind(this),
      },
      {
        name: 'should allow multiple clients with unique client IDs',
        fn: this.testMultipleClients.bind(this),
      },
      {
        name: 'should handle duplicate client ID by disconnecting previous client',
        fn: this.testDuplicateClientId.bind(this),
      },
      {
        name: 'should gracefully disconnect from broker',
        fn: this.testGracefulDisconnect.bind(this),
      },
      {
        name: 'should force disconnect immediately',
        fn: this.testForceDisconnect.bind(this),
      },
      {
        name: 'should timeout if connection takes too long',
        fn: this.testConnectionTimeout.bind(this),
      },
      {
        name: 'should generate unique client ID if not provided',
        fn: this.testAutoClientId.bind(this),
      },
      {
        name: 'should set keep-alive interval correctly',
        fn: this.testKeepAliveInterval.bind(this),
      },
      {
        name: 'should track connection metadata',
        fn: this.testConnectionMetadata.bind(this),
      },
      {
        name: 'should handle multiple sequential connections',
        fn: this.testSequentialConnections.bind(this),
      },
      {
        name: 'should correctly report connection state',
        fn: this.testConnectionState.bind(this),
      },
      {
        name: 'should handle concurrent connections',
        fn: this.testConcurrentConnections.bind(this),
      },
    ];
  }

  async testBasicConnection() {
    const client = new MQTTClient(config.mqtt);
    await client.connect();
    const connack = client.getConnack();

    if (!connack) {
      throw new Error('CONNACK not received');
    }

    await client.disconnect();
  }

  async testProtocolVersion() {
    const client = new MQTTClient({ ...config.mqtt, protocolVersion: 4 });
    await client.connect();
    await client.disconnect();
  }

  async testCleanSession() {
    const clientId = `test-clean-${Date.now()}`;
    const client = new MQTTClient({ ...config.mqtt, clientId, clean: true });
    await client.connect();
    const connack = client.getConnack();

    if (connack.sessionPresent) {
      throw new Error('Session should not be present with clean=true');
    }

    await client.disconnect();
  }

  async testPersistentSession() {
    const clientId = `test-persistent-${Date.now()}`;

    // First connection with clean=false
    const client1 = new MQTTClient({ ...config.mqtt, clientId, clean: false });
    await client1.connect();
    await client1.subscribe('test/persistent', { qos: 1 });
    await client1.disconnect();

    // Wait a bit
    await new Promise(resolve => setTimeout(resolve, 500));

    // Reconnect with clean=false
    const client2 = new MQTTClient({ ...config.mqtt, clientId, clean: false });
    await client2.connect();
    const connack = client2.getConnack();

    if (!connack.sessionPresent) {
      throw new Error('Session should be present with clean=false on reconnect');
    }

    await client2.disconnect();
  }

  async testMultipleClients() {
    const clients = [];
    for (let i = 0; i < 3; i++) {
      const client = new MQTTClient({ ...config.mqtt, clientId: `test-multi-${i}-${Date.now()}` });
      await client.connect();
      clients.push(client);
    }

    for (const client of clients) {
      await client.disconnect();
    }
  }

  async testDuplicateClientId() {
    const clientId = `test-duplicate-${Date.now()}`;

    const client1 = new MQTTClient({ ...config.mqtt, clientId });
    await client1.connect();

    const client2 = new MQTTClient({ ...config.mqtt, clientId });
    await client2.connect();

    // Wait a bit for first client to be disconnected
    await new Promise(resolve => setTimeout(resolve, 100));

    if (client1.isConnected()) {
      throw new Error('First client should be disconnected when second client connects with same ID');
    }

    await client2.disconnect();
  }

  async testGracefulDisconnect() {
    const client = new MQTTClient(config.mqtt);
    await client.connect();
    await client.disconnect(false);

    if (client.isConnected()) {
      throw new Error('Client should be disconnected');
    }
  }

  async testForceDisconnect() {
    const client = new MQTTClient(config.mqtt);
    await client.connect();
    await client.disconnect(true);

    if (client.isConnected()) {
      throw new Error('Client should be force disconnected');
    }
  }

  async testConnectionTimeout() {
    const client = new MQTTClient({
      ...config.mqtt,
      host: '192.0.2.1', // Non-routable IP
      connectTimeout: 3000,
    });

    try {
      await client.connect();
      throw new Error('Should have timed out');
    } catch (err) {
      if (!err.message.includes('timeout')) {
        throw err;
      }
    }
  }

  async testAutoClientId() {
    const client1 = new MQTTClient({ ...config.mqtt });
    const client2 = new MQTTClient({ ...config.mqtt });

    await client1.connect();
    await client2.connect();

    const id1 = client1.getClientId();
    const id2 = client2.getClientId();

    if (id1 === id2) {
      throw new Error('Auto-generated client IDs should be unique');
    }

    await client1.disconnect();
    await client2.disconnect();
  }

  async testKeepAliveInterval() {
    const client = new MQTTClient({ ...config.mqtt, keepalive: 30 });
    await client.connect();

    if (client.options.keepalive !== 30) {
      throw new Error('Keep-alive interval not set correctly');
    }

    await client.disconnect();
  }

  async testConnectionMetadata() {
    const client = new MQTTClient(config.mqtt);
    await client.connect();

    const metadata = client.getMetadata();

    if (!metadata.connectionTime) {
      throw new Error('Connection time not recorded');
    }

    if (!metadata.connackReceived) {
      throw new Error('CONNACK not marked as received');
    }

    await client.disconnect();

    if (!metadata.disconnectionTime) {
      throw new Error('Disconnection time not recorded');
    }
  }

  async testSequentialConnections() {
    const client = new MQTTClient(config.mqtt);

    for (let i = 0; i < 3; i++) {
      await client.connect();
      await new Promise(resolve => setTimeout(resolve, 100));
      await client.disconnect();
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

  async testConnectionState() {
    const client = new MQTTClient(config.mqtt);

    if (client.isConnected()) {
      throw new Error('Client should not be connected initially');
    }

    await client.connect();

    if (!client.isConnected()) {
      throw new Error('Client should be connected after connect()');
    }

    await client.disconnect();

    if (client.isConnected()) {
      throw new Error('Client should not be connected after disconnect()');
    }
  }

  async testConcurrentConnections() {
    const clients = [];
    const promises = [];

    for (let i = 0; i < 5; i++) {
      const client = new MQTTClient({ ...config.mqtt, clientId: `test-concurrent-${i}-${Date.now()}` });
      clients.push(client);
      promises.push(client.connect());
    }

    await Promise.all(promises);

    for (const client of clients) {
      if (!client.isConnected()) {
        throw new Error('All clients should be connected');
      }
    }

    await Promise.all(clients.map(c => c.disconnect()));
  }

  getTests() {
    return this.tests;
  }
}

module.exports = ConnectionLifecycleTests;
