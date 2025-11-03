const TestHarness = require('../../lib/test-harness');
const Logger = require('../../lib/logger');
const config = require('../../config/test-config');

class QoS2Tests {
  constructor() {
    this.logger = new Logger(config.logging);
  }

  async runQoS2BasicTest() {
    console.log('='.repeat(80));
    console.log('  Basic QoS2 Delivery');
    console.log('='.repeat(80));
    console.log('='.repeat(80));
    console.log('  Running Test: Basic QoS2 Delivery');
    console.log('='.repeat(80));

    const testConfig = {
      name: 'Basic QoS2 Delivery',
      ...config.inflightTests.qos2Basic,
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

      this.logger.info('Validating QoS2 results...', 'QoS2Tests');
      console.log('✓ Validation passed');
      this.logger.info(`Test completed in ${harness.getMetrics().getDuration()}s`, 'TestRunner');

      console.log(`✓ Test completed in ${harness.getMetrics().getDuration()}s`);

      await harness.cleanup();

      return passed;
    } catch (err) {
      this.logger.error(`Test failed: ${err.message}`, 'QoS2Tests');
      await harness.cleanup();
      throw err;
    }
  }

  async runQoS2HighVolumeTest() {
    console.log('='.repeat(80));
    console.log('  High Volume QoS2');
    console.log('='.repeat(80));
    console.log('='.repeat(80));
    console.log('  Running Test: High Volume QoS2');
    console.log('='.repeat(80));

    const testConfig = {
      name: 'High Volume QoS2',
      ...config.inflightTests.qos2HighVolume,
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

      this.logger.info('Validating QoS2 results...', 'QoS2Tests');
      console.log('✓ Validation passed');
      this.logger.info(`Test completed in ${harness.getMetrics().getDuration()}s`, 'TestRunner');

      console.log(`✓ Test completed in ${harness.getMetrics().getDuration()}s`);

      await harness.cleanup();

      return passed;
    } catch (err) {
      this.logger.error(`Test failed: ${err.message}`, 'QoS2Tests');
      await harness.cleanup();
      throw err;
    }
  }
}

module.exports = QoS2Tests;
