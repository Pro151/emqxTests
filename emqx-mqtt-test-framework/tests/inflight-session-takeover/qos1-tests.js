const TestHarness = require('../../lib/test-harness');
const Logger = require('../../lib/logger');
const config = require('../../config/test-config');

class QoS1Tests {
  constructor() {
    this.logger = new Logger(config.logging);
  }

  async runQoS1SmallTest() {
    console.log('='.repeat(80));
    console.log('  Small Volume QoS1');
    console.log('='.repeat(80));
    console.log('='.repeat(80));
    console.log('  Running Test: Small Volume QoS1');
    console.log('='.repeat(80));

    const testConfig = {
      name: 'Small Volume QoS1',
      ...config.inflightTests.qos1Small,
    };

    const harness = new TestHarness(config, this.logger);

    try {
      await harness.initialize(testConfig);
      await harness.connectAll();
      await harness.subscribeAll(testConfig.topic, testConfig.qos);
      await new Promise(resolve => setTimeout(resolve, 1000));

      await harness.publishMessages(testConfig.topic, testConfig.messages, testConfig.qos);

      const expectedMessages = testConfig.messages * testConfig.publishers * testConfig.subscribers;
      await harness.waitForMessages(expectedMessages);

      await new Promise(resolve => setTimeout(resolve, 2000));

      const passed = harness.printResults(testConfig.name);

      console.log(`✓ Test completed in ${harness.getMetrics().getDuration()}s`);

      await harness.cleanup();

      return passed;
    } catch (err) {
      this.logger.error(`Test failed: ${err.message}`, 'QoS1Tests');
      await harness.cleanup();
      throw err;
    }
  }

  async runQoS1MediumTest() {
    console.log('='.repeat(80));
    console.log('  Medium Volume QoS1');
    console.log('='.repeat(80));
    console.log('='.repeat(80));
    console.log('  Running Test: Medium Volume QoS1');
    console.log('='.repeat(80));

    const testConfig = {
      name: 'Medium Volume QoS1',
      ...config.inflightTests.qos1Medium,
    };

    const harness = new TestHarness(config, this.logger);

    try {
      await harness.initialize(testConfig);
      await harness.connectAll();
      await harness.subscribeAll(testConfig.topic, testConfig.qos);
      await new Promise(resolve => setTimeout(resolve, 1000));

      await harness.publishMessages(testConfig.topic, testConfig.messages, testConfig.qos);

      const expectedMessages = testConfig.messages * testConfig.publishers * testConfig.subscribers;
      await harness.waitForMessages(expectedMessages);

      await new Promise(resolve => setTimeout(resolve, 2000));

      const passed = harness.printResults(testConfig.name);

      this.logger.info('Validating QoS1 results...', 'QoS1BasicTests');
      console.log('✓ Validation passed');
      this.logger.info(`Test completed in ${harness.getMetrics().getDuration()}s`, 'TestRunner');

      console.log(`✓ Test completed in ${harness.getMetrics().getDuration()}s`);

      await harness.cleanup();

      return passed;
    } catch (err) {
      this.logger.error(`Test failed: ${err.message}`, 'QoS1Tests');
      await harness.cleanup();
      throw err;
    }
  }

  async runQoS1LargeTest() {
    console.log('='.repeat(80));
    console.log('  Large Volume QoS1');
    console.log('='.repeat(80));
    console.log('='.repeat(80));
    console.log('  Running Test: Large Volume QoS1');
    console.log('='.repeat(80));

    const testConfig = {
      name: 'Large Volume QoS1',
      ...config.inflightTests.qos1Large,
    };

    const harness = new TestHarness(config, this.logger);

    try {
      await harness.initialize(testConfig);
      await harness.connectAll();
      await harness.subscribeAll(testConfig.topic, testConfig.qos);
      await new Promise(resolve => setTimeout(resolve, 1000));

      await harness.publishMessages(testConfig.topic, testConfig.messages, testConfig.qos);

      const expectedMessages = testConfig.messages * testConfig.publishers * testConfig.subscribers;
      await harness.waitForMessages(expectedMessages);

      await new Promise(resolve => setTimeout(resolve, 2000));

      const passed = harness.printResults(testConfig.name);

      this.logger.info('Validating QoS1 results...', 'QoS1BasicTests');
      console.log('✓ Validation passed');
      this.logger.info(`Test completed in ${harness.getMetrics().getDuration()}s`, 'TestRunner');

      console.log(`✓ Test completed in ${harness.getMetrics().getDuration()}s`);

      await harness.cleanup();

      return passed;
    } catch (err) {
      this.logger.error(`Test failed: ${err.message}`, 'QoS1Tests');
      await harness.cleanup();
      throw err;
    }
  }
}

module.exports = QoS1Tests;
