# Quick Start Guide

## 1. Install Dependencies (30 seconds)

```bash
cd emqx-mqtt-test-framework
npm install
```

## 2. Ensure EMQX is Running

### Option A: Using Docker (Recommended - Especially on Windows)

```bash
# Start EMQX in Docker (quickest and easiest)
docker run -d --name emqx \
  -p 1883:1883 -p 8083:8083 -p 8084:8084 \
  -p 8883:8883 -p 18083:18083 \
  emqx/emqx-enterprise:latest

# When container already exist
docker start emqx

# Check if EMQX is running
docker ps | grep emqx

# View logs
docker logs emqx

# Stop EMQX (when done)
docker stop emqx
docker rm emqx
```

**Dashboard Access**: http://localhost:18083 (default credentials: admin/public)

### Option B: Using Local Binary (Linux/macOS)

```bash
# Check if EMQX is running
./bin/emqx ping

# If not running, start it
./bin/emqx start

# Or use default port 1883
# The tests expect EMQX at mqtt://localhost:1883
```

### Option C: Build from Source (Advanced)

Requires Erlang/OTP 25/26/27. See main EMQX README.md for build instructions.

```bash
cd ../  # Go to EMQX root directory
make
_build/emqx-enterprise/rel/emqx/bin/emqx start
```

## 3. Run All Tests (1 minute)

```bash
# Run all MQTT v3.1.1 compliance tests (76 tests)
npm test

# Expected output:
# ╔═══════════════════════════════════════════════════════════════════════════╗
# ║                 MQTT v3.1.1 Test Framework for EMQX Broker              ║
# ╚═══════════════════════════════════════════════════════════════════════════╝
#
# 📦 Connection Lifecycle
#   ✓ should successfully connect to broker and receive CONNACK (117ms)
#   ✓ should connect using MQTT v3.1.1 protocol version (7ms)
#   ...
#
# 📊 TEST SUMMARY
# Total Tests:    76
# ✓ Passed:       74
# ✗ Failed:       0
# ⊘ Skipped:      2
# ⏱  Duration:     62829ms
# 📈 Pass Rate:    97.37%
#
# 🎉 All tests passed!
```

## 4. Run In-flight Tests (2 minutes)

```bash
# Run advanced in-flight & session takeover tests (7 tests)
npm run test:inflight

# Expected output:
# ================================================================================
#   MQTT In-flight & Session Takeover Test Framework
# ================================================================================
#
# ================================================================================
#   Small Volume QoS1
# ================================================================================
# ✓ All clients connected
# ✓ All subscribers subscribed to test/qos1/small
# ✓ Published 20 messages
# ✓ All 40 messages received
#
# ================================================================================
#   Test Results: Small Volume QoS1
# ================================================================================
# Duration: 4s
# Messages:
#   Published: 20
#   Received: 40
#   Unique Received: 20
#   Duplicates: 0
#   Lost: 0
# ✓ Test PASSED
```

## 5. View Results

Results are automatically saved to `reports/`:

```bash
# View v3.1.1 test results
cat reports/results.json

# View in-flight test results
cat reports/test-summary-*.json
```

## Run Specific Test Suites

```bash
# Connection tests only
npm run test:connection

# QoS tests only
npm run test:qos

# Error handling tests
npm run test:errors

# Specific in-flight test
node runners/run-inflight-tests.js --test=qos1-small
```

## Common Configurations

### Change Broker URL

Edit `config/test-config.js`:

```javascript
module.exports = {
  broker: {
    url: 'mqtt://your-broker:1883',
    host: 'your-broker',
    port: 1883,
  },
};
```

Or use environment variable:

```bash
export MQTT_BROKER_URL=mqtt://your-broker:1883
npm test
```

### Enable Debug Logging

```javascript
// config/test-config.js
logging: {
  level: 'debug',  // Change from 'info'
}
```

## Test Summary

### MQTT v3.1.1 Tests (76 tests)
- ✓ Connection Lifecycle (15 tests)
- ✓ QoS Levels (13 tests)
- ✓ Retained Messages (5 tests)
- ✓ Will Messages (4 tests)
- ✓ Session Persistence (6 tests)
- ✓ Topic Wildcards (9 tests)
- ✓ Keep-Alive (7 tests)
- ✓ Error Handling (17 tests)

### In-flight & Session Takeover Tests (7 tests)
- ✓ QoS1 (Small, Medium, Large)
- ✓ QoS2 (Basic, High Volume)
- ✓ Session (Persistent, Clean)

## Next Steps

1. ✅ Run full test suite
2. 📋 Review test results in `reports/`
3. 🔍 Check logs for any issues
4. 🚀 Integrate into CI/CD pipeline
5. 📚 Read [USAGE.md](USAGE.md) for detailed documentation

## Troubleshooting

### Port 1883 already in use (Windows)

If you see "bind: Only one usage of each socket address is normally permitted":

```bash
# Find what's using port 1883
netstat -ano | findstr :1883

# Kill the process (replace PID with actual process ID)
taskkill /F /PID <PID>

# Then restart EMQX Docker container
docker rm emqx
docker run -d --name emqx -p 1883:1883 -p 8083:8083 -p 8084:8084 -p 8883:8883 -p 18083:18083 emqx/emqx-enterprise:latest
```

### Tests fail to connect

```bash
# Check EMQX status (Docker)
docker ps | grep emqx
docker logs emqx

# Check EMQX status (Local binary)
./bin/emqx ping

# Check port is listening
netstat -an | grep 1883     # Linux/macOS
netstat -ano | findstr 1883  # Windows

# Verify broker configuration
emqx ctl status
```

### Tests timeout

Increase timeouts in `config/test-config.js`:

```javascript
timeouts: {
  connection: 20000,
  message: 10000,
  test: 180000,
}
```

### Need help?

- Check detailed logs in `reports/*.log`
- Enable debug mode: `LOG_LEVEL=debug npm test`
- Review [USAGE.md](USAGE.md) for comprehensive guide
- Check EMQX docs: https://www.emqx.io/docs

## That's It!

You now have a comprehensive MQTT test framework for EMQX. Happy testing! 🎉
