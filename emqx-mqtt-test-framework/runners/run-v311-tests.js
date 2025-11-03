const fs = require('fs');
const path = require('path');
const config = require('../config/test-config');
const Logger = require('../lib/logger');

// Import test suites
const ConnectionLifecycleTests = require('../tests/v311/connection-lifecycle.test');
const QoSLevelsTests = require('../tests/v311/qos-levels.test');
const RetainedMessagesTests = require('../tests/v311/retained-messages.test');
const WillMessagesTests = require('../tests/v311/will-messages.test');
const SessionPersistenceTests = require('../tests/v311/session-persistence.test');
const TopicWildcardsTests = require('../tests/v311/topic-wildcards.test');
const KeepAliveTests = require('../tests/v311/keep-alive.test');
const ErrorHandlingTests = require('../tests/v311/error-handling.test');

class TestRunner {
  constructor() {
    this.logger = new Logger(config.logging);
    this.results = {
      total: 0,
      passed: 0,
      failed: 0,
      skipped: 0,
      duration: 0,
      suites: [],
    };
    this.startTime = Date.now();
  }

  async run(suiteFilter = null) {
    console.log('╔═══════════════════════════════════════════════════════════════════════════╗');
    console.log('║                 MQTT v3.1.1 Test Framework for EMQX Broker              ║');
    console.log('╚═══════════════════════════════════════════════════════════════════════════╝');
    console.log('');
    console.log(`Broker:   ${config.broker.url}`);
    console.log(`Protocol: MQTT v3.1.1`);
    console.log(`Mode:     ${suiteFilter || 'All Suites'}`);
    console.log('');
    console.log('Registering all test suites...');
    console.log('');

    const suites = [
      { name: 'Connection Lifecycle', instance: new ConnectionLifecycleTests(), filter: 'connection' },
      { name: 'QoS Levels', instance: new QoSLevelsTests(), filter: 'qos' },
      { name: 'Retained Messages', instance: new RetainedMessagesTests(), filter: 'retained' },
      { name: 'Will Messages', instance: new WillMessagesTests(), filter: 'will' },
      { name: 'Session Persistence', instance: new SessionPersistenceTests(), filter: 'session' },
      { name: 'Topic Wildcards', instance: new TopicWildcardsTests(), filter: 'wildcards' },
      { name: 'Keep-Alive', instance: new KeepAliveTests(), filter: 'keepalive' },
      { name: 'Error Handling', instance: new ErrorHandlingTests(), filter: 'errors' },
    ];

    // Filter suites if requested
    const filteredSuites = suiteFilter
      ? suites.filter(s => s.filter === suiteFilter)
      : suites;

    if (filteredSuites.length === 0) {
      console.error(`No test suite found matching filter: ${suiteFilter}`);
      process.exit(1);
    }

    // Register all suites
    filteredSuites.forEach(suite => {
      console.log(`  ✓ ${suite.name}`);
    });

    console.log('');
    console.log('🚀 Starting MQTT v3.1.1 Test Framework');
    console.log('');

    // Run all test suites
    for (const suite of filteredSuites) {
      await this.runSuite(suite.name, suite.instance);
    }

    // Print summary
    this.printSummary();

    // Save results
    await this.saveResults();

    // Exit with appropriate code
    process.exit(this.results.failed > 0 ? 1 : 0);
  }

  async runSuite(suiteName, suiteInstance) {
    console.log(`📦 ${suiteName}`);

    const tests = suiteInstance.getTests();
    const suiteResult = {
      name: suiteName,
      passed: 0,
      failed: 0,
      skipped: 0,
      tests: [],
    };

    for (const test of tests) {
      if (test.skip) {
        console.log(`  ⊘ ${test.name} (skipped)`);
        suiteResult.skipped++;
        this.results.skipped++;
        this.results.total++;
        continue;
      }

      const testStartTime = Date.now();

      try {
        await test.fn();
        const duration = Date.now() - testStartTime;
        console.log(`  ✓ ${test.name} (${duration}ms)`);

        suiteResult.passed++;
        this.results.passed++;
        suiteResult.tests.push({
          name: test.name,
          status: 'passed',
          duration,
        });
      } catch (err) {
        const duration = Date.now() - testStartTime;
        console.log(`  ✗ ${test.name} (${duration}ms)`);
        console.log(`    Error: ${err.message}`);

        suiteResult.failed++;
        this.results.failed++;
        suiteResult.tests.push({
          name: test.name,
          status: 'failed',
          duration,
          error: err.message,
        });
      }

      this.results.total++;
    }

    this.results.suites.push(suiteResult);
    console.log('');
  }

  printSummary() {
    const duration = Date.now() - this.startTime;
    this.results.duration = duration;

    console.log('======================================================================');
    console.log('📊 TEST SUMMARY');
    console.log('======================================================================');
    console.log('');
    console.log(`Total Tests:    ${this.results.total}`);
    console.log(`✓ Passed:       ${this.results.passed}`);
    console.log(`✗ Failed:       ${this.results.failed}`);
    console.log(`⊘ Skipped:      ${this.results.skipped}`);
    console.log(`⏱  Duration:     ${duration}ms`);

    const passRate = this.results.total > 0
      ? ((this.results.passed / (this.results.total - this.results.skipped)) * 100).toFixed(2)
      : 0;
    console.log(`📈 Pass Rate:    ${passRate}%`);
    console.log('');

    if (this.results.failed === 0) {
      console.log('🎉 All tests passed!');
    } else {
      console.log(`❌ ${this.results.failed} test(s) failed`);
    }

    console.log('');
    console.log('======================================================================');
    console.log('');
  }

  async saveResults() {
    const resultsDir = path.join(__dirname, '..', 'reports');

    if (!fs.existsSync(resultsDir)) {
      fs.mkdirSync(resultsDir, { recursive: true });
    }

    const resultsFile = path.join(resultsDir, 'results.json');
    fs.writeFileSync(resultsFile, JSON.stringify(this.results, null, 2));

    console.log(`📄 Results saved to: ${resultsFile}`);
    console.log('');
  }
}

// Parse command line arguments
const args = process.argv.slice(2);
const suiteArg = args.find(arg => arg.startsWith('--suite='));
const suiteFilter = suiteArg ? suiteArg.split('=')[1] : null;

// Run tests
const runner = new TestRunner();
runner.run(suiteFilter).catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
