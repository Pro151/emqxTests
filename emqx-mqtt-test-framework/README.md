# EMQX MQTT Test Framework

Comprehensive MQTT v3.1.1 compliance and functionality test framework for EMQX broker.

## Features

- **76 MQTT v3.1.1 Compliance Tests** covering:
  - Connection Lifecycle (15 tests)
  - QoS Levels (13 tests)
  - Retained Messages (5 tests)
  - Will Messages (4 tests)
  - Session Persistence (6 tests)
  - Topic Wildcards (9 tests)
  - Keep-Alive Mechanism (7 tests)
  - Error Handling (17 tests)

- **7 In-flight & Session Takeover Tests** covering:
  - QoS1 delivery (small, medium, large volumes)
  - QoS2 delivery (basic, high volume)
  - Session management (persistent, clean)

## Prerequisites

- Node.js >= 14.0.0
- EMQX broker running on localhost:1883 (configurable)

## Installation

```bash
npm install
```

## Configuration

Edit `config/test-config.js` to customize:
- Broker URL
- MQTT protocol version
- Timeouts
- Test parameters

## Running Tests

### Run all tests
```bash
npm test
# or
npm run test:all
```

### Run specific test suites

```bash
# MQTT v3.1.1 tests
npm run test:v311

# In-flight & Session Takeover tests
npm run test:inflight

# Individual suites
npm run test:connection    # Connection Lifecycle
npm run test:qos          # QoS Levels
npm run test:retained     # Retained Messages
npm run test:will         # Will Messages
npm run test:session      # Session Persistence
npm run test:wildcards    # Topic Wildcards
npm run test:keepalive    # Keep-Alive
npm run test:errors       # Error Handling
```

## Test Results

Test results are saved to the `reports/` directory:
- `results.json` - Detailed test results
- `test-run-<timestamp>.log` - Test execution logs
- `test-summary-<timestamp>.json` - Summary statistics

## Test Coverage

### MQTT v3.1.1 Compliance Tests

#### Connection Lifecycle (15 tests)
- Basic connection and CONNACK
- Protocol version validation
- Clean/persistent session flags
- Multiple clients and unique IDs
- Duplicate client ID handling
- Graceful and forced disconnection
- Connection timeout
- Keep-alive configuration
- Metadata tracking
- Connection state reporting

#### QoS Levels (13 tests)
- QoS 0 (at most once)
- QoS 1 (at least once) with PUBACK
- QoS 2 (exactly once) with 4-way handshake
- QoS downgrade based on subscription
- Mixed QoS levels
- Multiple subscribers with different QoS
- High-throughput scenarios

#### Retained Messages (5 tests)
- Publish and receive retained messages
- Clear retained messages
- Multiple retained messages
- Update retained messages
- Retained message QoS handling

#### Will Messages (4 tests)
- Will message on unexpected disconnect
- No will message on graceful disconnect
- Will message with QoS 2
- Will message with retain flag

#### Session Persistence (6 tests)
- Subscription persistence across reconnects
- Clean session behavior
- Offline message queueing
- Session expiry
- QoS 2 message persistence
- Multiple subscriptions in persistent session

#### Topic Wildcards (9 tests)
- Single-level wildcard (+)
- Multi-level wildcard (#)
- Root level # wildcard
- Combination of + and #
- Multiple + wildcards
- Overlapping wildcard subscriptions
- $SYS topic handling
- High volume with wildcards

#### Keep-Alive Mechanism (7 tests)
- Ping maintenance
- PINGREQ/PINGRESP exchange
- Zero keep-alive (no timeout)
- Different keep-alive intervals
- Multiple clients with keep-alive
- Connection loss detection
- Timing accuracy

#### Error Handling (17 tests)
- Empty topics
- Null characters in topics
- Wildcards in publish topics
- Invalid wildcard positions
- Invalid QoS levels
- Connection to invalid broker
- Connection timeout
- Publish/subscribe on disconnected client
- Large payloads
- Empty payloads
- Very long topics
- Invalid topic filters
- Rapid connect/disconnect cycles
- Very long client IDs
- Special characters in client IDs

### In-flight & Session Takeover Tests (7 tests)

#### QoS1 Tests
- Small volume (2 publishers, 2 subscribers, 10 msgs)
- Medium volume (2 publishers, 2 subscribers, 50 msgs)
- Large volume (3 publishers, 3 subscribers, 50 msgs)

#### QoS2 Tests
- Basic delivery (2 publishers, 2 subscribers, 30 msgs)
- High volume (3 publishers, 3 subscribers, 50 msgs)

#### Session Tests
- Persistent session with offline message queuing
- Clean session without message persistence

## Architecture

```
emqx-mqtt-test-framework/
├── config/           # Configuration files
├── lib/              # Core library
│   ├── mqtt-client.js        # MQTT client wrapper
│   ├── test-harness.js       # Test execution harness
│   ├── metrics-collector.js  # Performance metrics
│   └── logger.js             # Logging utilities
├── tests/            # Test suites
│   ├── v311/                 # MQTT v3.1.1 tests
│   └── inflight-session-takeover/  # Advanced tests
├── runners/          # Test runners
└── reports/          # Test results and logs
```

## Contributing

1. Add new tests in the appropriate `tests/` subdirectory
2. Follow existing test patterns and naming conventions
3. Update this README with new test descriptions
4. Ensure all tests pass before submitting

## License

Apache-2.0

## Support

For issues or questions, please refer to the EMQX documentation or open an issue in the repository.
