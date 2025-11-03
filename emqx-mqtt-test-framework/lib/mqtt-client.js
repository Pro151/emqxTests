const mqtt = require('mqtt');

class MQTTClient {
  constructor(options = {}) {
    this.options = {
      host: options.host || 'localhost',
      port: options.port || 1883,
      protocol: options.protocol || 'mqtt',
      clientId: options.clientId || `mqtt-test-${Math.random().toString(16).substr(2, 8)}`,
      clean: options.clean !== undefined ? options.clean : true,
      keepalive: options.keepalive || 60,
      reconnectPeriod: options.reconnectPeriod || 0,
      connectTimeout: options.connectTimeout || 10000,
      protocolVersion: options.protocolVersion || 4,
      username: options.username,
      password: options.password,
      will: options.will,
      ...options,
    };

    this.client = null;
    this.connected = false;
    this.messages = [];
    this.subscriptions = new Map();
    this.metadata = {
      connectionTime: null,
      disconnectionTime: null,
      connackReceived: false,
      connackPacket: null,
    };
  }

  connect() {
    return new Promise((resolve, reject) => {
      const url = `${this.options.protocol}://${this.options.host}:${this.options.port}`;

      this.client = mqtt.connect(url, this.options);

      const timeout = setTimeout(() => {
        reject(new Error('Connection timeout'));
      }, this.options.connectTimeout);

      this.client.on('connect', (connack) => {
        clearTimeout(timeout);
        this.connected = true;
        this.metadata.connectionTime = Date.now();
        this.metadata.connackReceived = true;
        this.metadata.connackPacket = connack;
        resolve(connack);
      });

      this.client.on('error', (err) => {
        clearTimeout(timeout);
        reject(err);
      });

      this.client.on('message', (topic, message, packet) => {
        this.messages.push({
          topic,
          message: message.toString(),
          packet,
          receivedAt: Date.now(),
        });

        // Call subscription callbacks
        for (const [filter, callback] of this.subscriptions) {
          if (this.topicMatches(filter, topic)) {
            callback(topic, message, packet);
          }
        }
      });

      this.client.on('close', () => {
        this.connected = false;
        this.metadata.disconnectionTime = Date.now();
      });
    });
  }

  publish(topic, message, options = {}) {
    return new Promise((resolve, reject) => {
      if (!this.client || !this.connected) {
        return reject(new Error('Client not connected'));
      }

      const opts = {
        qos: options.qos || 0,
        retain: options.retain || false,
        ...options,
      };

      this.client.publish(topic, message, opts, (err) => {
        if (err) {
          reject(err);
        } else {
          resolve();
        }
      });
    });
  }

  subscribe(topic, options = {}, callback) {
    return new Promise((resolve, reject) => {
      if (!this.client || !this.connected) {
        return reject(new Error('Client not connected'));
      }

      const opts = {
        qos: options.qos || 0,
        ...options,
      };

      this.client.subscribe(topic, opts, (err, granted) => {
        if (err) {
          reject(err);
        } else {
          if (callback) {
            this.subscriptions.set(topic, callback);
          }
          resolve(granted);
        }
      });
    });
  }

  unsubscribe(topic) {
    return new Promise((resolve, reject) => {
      if (!this.client || !this.connected) {
        return reject(new Error('Client not connected'));
      }

      this.client.unsubscribe(topic, (err) => {
        if (err) {
          reject(err);
        } else {
          this.subscriptions.delete(topic);
          resolve();
        }
      });
    });
  }

  disconnect(force = false) {
    return new Promise((resolve) => {
      if (!this.client) {
        return resolve();
      }

      if (force) {
        this.client.end(true, () => {
          this.connected = false;
          this.metadata.disconnectionTime = Date.now();
          resolve();
        });
      } else {
        this.client.end(false, () => {
          this.connected = false;
          this.metadata.disconnectionTime = Date.now();
          resolve();
        });
      }
    });
  }

  forceDisconnect() {
    if (this.client && this.client.stream) {
      this.client.stream.destroy();
      this.connected = false;
      this.metadata.disconnectionTime = Date.now();
    }
  }

  waitForMessages(count, timeout = 5000) {
    return new Promise((resolve, reject) => {
      const startTime = Date.now();
      const checkInterval = setInterval(() => {
        if (this.messages.length >= count) {
          clearInterval(checkInterval);
          resolve(this.messages);
        } else if (Date.now() - startTime > timeout) {
          clearInterval(checkInterval);
          reject(new Error(`Timeout waiting for ${count} messages, got ${this.messages.length}`));
        }
      }, 10);
    });
  }

  clearMessages() {
    this.messages = [];
  }

  getMessages() {
    return this.messages;
  }

  getMessageCount() {
    return this.messages.length;
  }

  isConnected() {
    return this.connected;
  }

  getClientId() {
    return this.options.clientId;
  }

  getMetadata() {
    return this.metadata;
  }

  getConnack() {
    return this.metadata.connackPacket;
  }

  // Topic matching for wildcards
  topicMatches(filter, topic) {
    const filterParts = filter.split('/');
    const topicParts = topic.split('/');

    for (let i = 0; i < filterParts.length; i++) {
      if (filterParts[i] === '#') {
        return true;
      }
      if (filterParts[i] === '+') {
        if (i >= topicParts.length) {
          return false;
        }
        continue;
      }
      if (filterParts[i] !== topicParts[i]) {
        return false;
      }
    }

    return filterParts.length === topicParts.length;
  }

  // Simulate disconnect (for testing)
  simulateDisconnect() {
    if (this.client && this.client.stream) {
      this.client.stream.destroy();
    }
  }
}

module.exports = MQTTClient;
