module.exports = {
  // Broker configuration
  broker: {
    url: process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883',
    host: process.env.MQTT_BROKER_HOST || 'localhost',
    port: parseInt(process.env.MQTT_BROKER_PORT || '1883', 10),
  },

  // MQTT protocol settings
  mqtt: {
    protocolVersion: 4, // MQTT 3.1.1
    protocolId: 'MQTT',
    keepalive: 60,
    clean: true,
    reconnectPeriod: 0, // Disable auto-reconnect for testing
  },

  // Test timeouts (milliseconds)
  timeouts: {
    connection: 10000,
    message: 5000,
    keepalive: 65000,
    disconnect: 5000,
    test: 120000, // 2 minutes per test
  },

  // Test parameters
  test: {
    messageDelayMs: 10,
    largeBatchSize: 100,
    highThroughputMessages: 1000,
    maxPayloadSize: 256 * 1024 * 1024, // 256MB MQTT max
    longTopicLength: 65535, // MQTT max topic length
    maxClientIdLength: 65535,
  },

  // Logging
  logging: {
    level: process.env.LOG_LEVEL || 'info', // 'debug', 'info', 'warn', 'error'
    file: true,
    console: true,
  },

  // Reporting
  reporting: {
    outputDir: './reports',
    saveResults: true,
    exportJson: true,
    exportCsv: false,
  },

  // In-flight test configuration
  inflightTests: {
    qos1Small: {
      publishers: 2,
      subscribers: 2,
      messages: 10,
      qos: 1,
      topic: 'test/qos1/small',
    },
    qos1Medium: {
      publishers: 2,
      subscribers: 2,
      messages: 50,
      qos: 1,
      topic: 'test/qos1/medium',
    },
    qos1Large: {
      publishers: 3,
      subscribers: 3,
      messages: 50,
      qos: 1,
      topic: 'test/qos1/large',
    },
    qos2Basic: {
      publishers: 2,
      subscribers: 2,
      messages: 30,
      qos: 2,
      topic: 'test/qos2/basic',
    },
    qos2HighVolume: {
      publishers: 3,
      subscribers: 3,
      messages: 50,
      qos: 2,
      topic: 'test/qos2/highvolume',
    },
    sessionPersistent: {
      publishers: 1,
      subscribers: 1,
      messages: 50,
      qos: 1,
      topic: 'test/session/persistent',
      cleanSession: false,
      offlineMessages: 30,
      onlineMessages: 20,
    },
    sessionClean: {
      publishers: 1,
      subscribers: 1,
      messages: 30,
      qos: 1,
      topic: 'test/session/clean',
      cleanSession: true,
      offlineMessages: 20,
      onlineMessages: 10,
    },
  },
};
