const fs = require('fs');
const path = require('path');
const config = require('../config/test-config');
const Logger = require('../lib/logger');

// Import test classes
const QoS1Tests = require('../tests/inflight-session-takeover/qos1-tests');
const QoS2Tests = require('../tests/inflight-session-takeover/qos2-tests');
const SessionTests = require('../tests/inflight-session-takeover/session-tests');

class InflightTestRunner {
  constructor() {
    this.logger = new Logger({
      ...config.logging,
      logFile: path.join(config.reporting.outputDir, `test-run-${new Date().toISOString().replace(/[:.]/g, '-')}.log`),
    });

    this.results = {
      total: 0,
      passed: 0,
      failed: 0,
      tests: [],
    };
    this.startTime = Date.now();

    // Ensure results directory exists
    if (!fs.existsSync(config.reporting.outputDir)) {
      fs.mkdirSync(config.reporting.outputDir, { recursive: true });
    }
  }

  async run(testFilter = 'all') {
    console.log('='.repeat(80));
    console.log('  MQTT In-flight & Session Takeover Test Framework');
    console.log('='.repeat(80));

    this.logger.info(`Log level: ${config.logging.level}`, 'TestRunner');
    this.logger.info(`Results directory: ${config.reporting.outputDir}`, 'TestRunner');
    this.logger.info(`Log file: ${this.logger.logFile}`, 'TestRunner');
    this.logger.info('', 'TestRunner');
    this.logger.info(`Broker: ${config.broker.url}`, 'TestRunner');
    this.logger.info(`Export results: ${config.reporting.saveResults}`, 'TestRunner');

    console.log('='.repeat(80));
    console.log(`  Running Test Suite: ${testFilter.toUpperCase()}`);
    console.log('='.repeat(80));

    const tests = this.getTests(testFilter);

    this.logger.info(`Tests in suite: ${tests.length}`, 'TestRunner');
    this.logger.info('', 'TestRunner');

    for (const test of tests) {
      await this.runTest(test);
    }

    this.printSummary();
    await this.saveResults();

    process.exit(this.results.failed > 0 ? 1 : 0);
  }

  getTests(filter) {
    const qos1Tests = new QoS1Tests();
    const qos2Tests = new QoS2Tests();
    const sessionTests = new SessionTests();

    const allTests = [
      { name: 'qos1-small', fn: qos1Tests.runQoS1SmallTest.bind(qos1Tests) },
      { name: 'qos1-medium', fn: qos1Tests.runQoS1MediumTest.bind(qos1Tests) },
      { name: 'qos1-large', fn: qos1Tests.runQoS1LargeTest.bind(qos1Tests) },
      { name: 'qos2-basic', fn: qos2Tests.runQoS2BasicTest.bind(qos2Tests) },
      { name: 'qos2-highvolume', fn: qos2Tests.runQoS2HighVolumeTest.bind(qos2Tests) },
      { name: 'session-persistent', fn: sessionTests.runPersistentSessionTest.bind(sessionTests) },
      { name: 'session-clean', fn: sessionTests.runCleanSessionTest.bind(sessionTests) },
    ];

    if (filter === 'all') {
      return allTests;
    }

    return allTests.filter(t => t.name === filter);
  }

  async runTest(test) {
    console.log('='.repeat(80));
    this.logger.info(`Running test: ${test.name}`, 'TestRunner');
    this.logger.info('='.repeat(80), 'TestRunner');

    const startTime = Date.now();

    try {
      const passed = await test.fn();
      const duration = Math.round((Date.now() - startTime) / 1000);

      this.logger.info(`Test completed in ${duration}s`, 'TestRunner');

      this.results.tests.push({
        name: test.name,
        status: passed ? 'passed' : 'failed',
        duration,
      });

      if (passed) {
        this.results.passed++;
      } else {
        this.results.failed++;
      }

      this.results.total++;

      // Wait between tests
      await new Promise(resolve => setTimeout(resolve, 2000));
    } catch (err) {
      const duration = Math.round((Date.now() - startTime) / 1000);

      this.logger.error(`Test failed: ${err.message}`, 'TestRunner');

      this.results.tests.push({
        name: test.name,
        status: 'failed',
        duration,
        error: err.message,
      });

      this.results.failed++;
      this.results.total++;
    }

    this.logger.info('', 'TestRunner');
  }

  printSummary() {
    console.log('='.repeat(80));
    console.log('  Test Run Summary');
    console.log('='.repeat(80));

    this.logger.info('', 'TestRunner');
    this.logger.info(`Total Tests: ${this.results.total}`, 'TestRunner');
    this.logger.info(`✓ Passed: ${this.results.passed}`, 'TestRunner');

    if (this.results.failed > 0) {
      this.logger.info(`✗ Failed: ${this.results.failed}`, 'TestRunner');
    }

    this.logger.info('', 'TestRunner');
    this.logger.info('Test Results:', 'TestRunner');

    this.results.tests.forEach(test => {
      const status = test.status === 'passed' ? '✓' : '✗';
      this.logger.info(`${status}   ${status} ${test.name} (${test.duration}s)`, 'TestRunner');
    });

    this.logger.info('', 'TestRunner');

    const successRate = this.results.total > 0
      ? ((this.results.passed / this.results.total) * 100).toFixed(1)
      : 0;

    this.logger.info(`Success Rate: ${successRate}%`, 'TestRunner');
    this.logger.info('', 'TestRunner');
  }

  async saveResults() {
    if (!config.reporting.saveResults) {
      return;
    }

    const summaryFile = path.join(
      config.reporting.outputDir,
      `test-summary-${new Date().toISOString().replace(/[:.]/g, '-')}.json`
    );

    fs.writeFileSync(
      summaryFile,
      JSON.stringify(
        {
          ...this.results,
          duration: Date.now() - this.startTime,
          timestamp: new Date().toISOString(),
        },
        null,
        2
      )
    );

    this.logger.info(`Summary exported to: ${summaryFile}`, 'TestRunner');
  }
}

// Parse command line arguments
const args = process.argv.slice(2);
const testArg = args.find(arg => arg.startsWith('--test='));
const testFilter = testArg ? testArg.split('=')[1] : 'all';

// Run tests
const runner = new InflightTestRunner();
runner.run(testFilter).catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
