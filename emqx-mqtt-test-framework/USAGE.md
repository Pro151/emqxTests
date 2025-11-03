# EMQX MQTT Test Framework - Usage Guide

## Quick Start

### 1. Installation

```bash
cd emqx-mqtt-test-framework
npm install
```

### 2. Start EMQX Broker

Make sure EMQX is running on localhost:1883 (or configure the broker URL in `config/test-config.js`):

```bash
# If EMQX is not running, start it
./bin/emqx start
```

### 3. Run Tests

```bash
# Run all MQTT v3.1.1 tests
npm test

# Or
npm run test:v311
```

## Running Specific Test Suites

### MQTT v3.1.1 Individual Suites

```bash
# Connection Lifecycle tests (15 tests)
npm run test:connection

# QoS Level tests (13 tests)
npm run test:qos

# Retained Messages tests (5 tests)
npm run test:retained

# Will Messages tests (4 tests)
npm run test:will

# Session Persistence tests (6 tests)
npm run test:session

# Topic Wildcards tests (9 tests)
npm run test:wildcards

# Keep-Alive tests (7 tests)
npm run test:keepalive

# Error Handling tests (17 tests)
npm run test:errors
```

### In-flight & Session Takeover Tests

```bash
# Run all in-flight tests
npm run test:inflight

# Run specific tests
node runners/run-inflight-tests.js --test=qos1-small
node runners/run-inflight-tests.js --test=qos1-medium
node runners/run-inflight-tests.js --test=qos1-large
node runners/run-inflight-tests.js --test=qos2-basic
node runners/run-inflight-tests.js --test=qos2-highvolume
node runners/run-inflight-tests.js --test=session-persistent
node runners/run-inflight-tests.js --test=session-clean
```

## Configuration

Edit `config/test-config.js` to customize the test environment:

```javascript
module.exports = {
  broker: {
    url: 'mqtt://localhost:1883',  // Change broker URL
    host: 'localhost',               // Change broker host
    port: 1883,                      // Change broker port
  },

  timeouts: {
    connection: 10000,  // Connection timeout (ms)
    message: 5000,      // Message delivery timeout (ms)
    test: 120000,       // Per-test timeout (ms)
  },

  logging: {
    level: 'info',      // 'debug', 'info', 'warn', 'error'
    file: true,         // Save logs to file
    console: true,      // Print logs to console
  },
};
```

## Understanding Test Results

### Console Output

Tests display real-time progress with colored indicators:
- `✓` - Test passed
- `✗` - Test failed
- `⊘` - Test skipped

### Summary Statistics

After all tests complete, you'll see:
- Total tests run
- Number passed/failed/skipped
- Total duration
- Pass rate percentage

### Detailed Reports

Test results are saved in the `reports/` directory:

```
reports/
├── results.json                          # v3.1.1 test results
└── test-summary-<timestamp>.json         # In-flight test summary
```

#### results.json Structure

```json
{
  "total": 76,
  "passed": 74,
  "failed": 0,
  "skipped": 2,
  "duration": 62829,
  "suites": [
    {
      "name": "Connection Lifecycle",
      "passed": 15,
      "failed": 0,
      "skipped": 0,
      "tests": [
        {
          "name": "should successfully connect to broker and receive CONNACK",
          "status": "passed",
          "duration": 117
        }
      ]
    }
  ]
}
```

## Test Coverage Details

### MQTT v3.1.1 Compliance Tests (76 tests)

#### Connection Lifecycle (15 tests)
Tests broker connection handling, session management, and client identification:
- Basic CONNACK flow
- Protocol version negotiation
- Clean and persistent sessions
- Duplicate client ID handling
- Graceful and forced disconnection
- Connection timeouts and metadata tracking

#### QoS Levels (13 tests)
Validates Quality of Service guarantees:
- QoS 0: At most once delivery
- QoS 1: At least once with PUBACK
- QoS 2: Exactly once with 4-way handshake
- QoS downgrade based on subscription
- High-throughput scenarios

#### Retained Messages (5 tests)
Tests message retention capabilities:
- Publishing and receiving retained messages
- Clearing retained messages
- Multiple retained messages on different topics
- Updating retained messages
- QoS handling for retained messages

#### Will Messages (4 tests)
Validates Last Will and Testament functionality:
- Will delivery on unexpected disconnect
- No will on graceful disconnect
- Will messages with different QoS levels
- Retained will messages

#### Session Persistence (6 tests)
Tests session state management:
- Subscription persistence across reconnects
- Clean session behavior
- Offline message queuing
- Session expiry handling
- QoS 2 message persistence

#### Topic Wildcards (9 tests)
Validates topic filter matching:
- Single-level wildcard (+)
- Multi-level wildcard (#)
- Wildcard combinations
- $SYS topic handling
- High-volume wildcard subscriptions

#### Keep-Alive Mechanism (7 tests)
Tests connection maintenance:
- PINGREQ/PINGRESP exchange
- Keep-alive timing accuracy
- Zero keep-alive (no timeout)
- Multiple clients with keep-alive
- Connection loss detection

#### Error Handling (17 tests)
Validates error scenarios and edge cases:
- Invalid topics (empty, null characters, wildcards)
- Invalid QoS levels
- Connection failures
- Operations on disconnected clients
- Large payloads and long topics
- Rapid connect/disconnect cycles
- Special characters in client IDs

### In-flight & Session Takeover Tests (7 tests)

#### QoS 1 Tests (3 tests)
- **Small Volume**: 2 pub, 2 sub, 10 msgs each
- **Medium Volume**: 2 pub, 2 sub, 50 msgs each
- **Large Volume**: 3 pub, 3 sub, 50 msgs each

Validates message delivery under increasing load.

#### QoS 2 Tests (2 tests)
- **Basic**: 2 pub, 2 sub, 30 msgs each
- **High Volume**: 3 pub, 3 sub, 50 msgs each

Tests exactly-once delivery guarantees.

#### Session Tests (2 tests)
- **Persistent Session**: Tests offline message queuing
- **Clean Session**: Validates message loss on clean session

## Troubleshooting

### Connection Failures

If tests fail to connect to the broker:

1. Verify EMQX is running:
   ```bash
   ./bin/emqx ping
   ```

2. Check broker is listening on expected port:
   ```bash
   netstat -an | grep 1883
   ```

3. Update broker configuration:
   ```javascript
   // config/test-config.js
   broker: {
     url: 'mqtt://your-broker-host:port',
   }
   ```

### Test Timeouts

If tests timeout frequently:

1. Increase timeout values in `config/test-config.js`:
   ```javascript
   timeouts: {
     connection: 20000,  // Increase from 10000
     message: 10000,     // Increase from 5000
     test: 180000,       // Increase from 120000
   }
   ```

2. Check broker performance and load

3. Reduce test concurrency in specific tests

### Debugging Failed Tests

Enable debug logging:

```javascript
// config/test-config.js
logging: {
  level: 'debug',  // Change from 'info'
}
```

Run individual failing test:

```bash
# For v3.1.1 tests
npm run test:connection  # Run specific suite

# For in-flight tests
node runners/run-inflight-tests.js --test=qos1-small
```

Check logs in `reports/` directory for detailed execution traces.

## Environment Variables

You can override configuration using environment variables:

```bash
# Set broker URL
export MQTT_BROKER_URL=mqtt://emqx.example.com:1883

# Set log level
export LOG_LEVEL=debug

# Run tests
npm test
```

## Continuous Integration

Example GitHub Actions workflow:

```yaml
name: MQTT Tests

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest

    services:
      emqx:
        image: emqx/emqx:latest
        ports:
          - 1883:1883

    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '18'

      - name: Install dependencies
        run: |
          cd emqx-mqtt-test-framework
          npm install

      - name: Run MQTT v3.1.1 tests
        run: |
          cd emqx-mqtt-test-framework
          npm run test:v311

      - name: Run In-flight tests
        run: |
          cd emqx-mqtt-test-framework
          npm run test:inflight

      - name: Upload test results
        if: always()
        uses: actions/upload-artifact@v2
        with:
          name: test-results
          path: emqx-mqtt-test-framework/reports/
```

## Advanced Usage

### Creating Custom Tests

1. Create a new test file in `tests/v311/`:

```javascript
const MQTTClient = require('../../lib/mqtt-client');
const config = require('../../config/test-config');

class CustomTests {
  constructor() {
    this.tests = [];
    this.registerTests();
  }

  registerTests() {
    this.tests = [
      {
        name: 'my custom test',
        fn: this.testCustomFeature.bind(this),
      },
    ];
  }

  async testCustomFeature() {
    const client = new MQTTClient(config.mqtt);
    await client.connect();

    // Your test logic here

    await client.disconnect();
  }

  getTests() {
    return this.tests;
  }
}

module.exports = CustomTests;
```

2. Register your test suite in `runners/run-v311-tests.js`

3. Run your tests:
   ```bash
   node runners/run-v311-tests.js
   ```

## Performance Benchmarking

The framework includes throughput measurements for QoS tests:

```
✓ should handle high-throughput QoS 1 messages (15ms)
    → Throughput: 1363.64 msgs/sec
```

Monitor these metrics to track broker performance across releases.

## Support

For issues or questions:
- Check EMQX documentation: https://www.emqx.io/docs
- Review test logs in `reports/`
- Enable debug logging for detailed traces

## Next Steps

1. Run full test suite against your EMQX deployment
2. Integrate tests into CI/CD pipeline
3. Customize configuration for your environment
4. Add custom tests for specific use cases
5. Monitor test results and performance metrics
