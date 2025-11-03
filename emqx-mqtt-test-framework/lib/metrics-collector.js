class MetricsCollector {
  constructor() {
    this.reset();
  }

  reset() {
    this.startTime = Date.now();
    this.endTime = null;
    this.published = 0;
    this.received = 0;
    this.duplicates = 0;
    this.latencies = [];
    this.messageIds = new Set();
    this.receivedIds = new Set();
    this.errors = [];
  }

  recordPublish() {
    this.published++;
  }

  recordReceive(messageId, publishTime) {
    this.received++;

    if (this.receivedIds.has(messageId)) {
      this.duplicates++;
    } else {
      this.receivedIds.add(messageId);
    }

    if (publishTime) {
      const latency = Date.now() - publishTime;
      this.latencies.push(latency);
    }
  }

  recordError(error) {
    this.errors.push({
      timestamp: Date.now(),
      message: error.message || error,
      stack: error.stack,
    });
  }

  markEnd() {
    this.endTime = Date.now();
  }

  getDuration() {
    const end = this.endTime || Date.now();
    return Math.round((end - this.startTime) / 1000);
  }

  getDurationMs() {
    const end = this.endTime || Date.now();
    return end - this.startTime;
  }

  getUniqueReceived() {
    return this.receivedIds.size;
  }

  getLost() {
    return Math.max(0, this.published - this.receivedIds.size);
  }

  getAvgLatency() {
    if (this.latencies.length === 0) return 0;
    const sum = this.latencies.reduce((a, b) => a + b, 0);
    return Math.round(sum / this.latencies.length);
  }

  getPercentile(p) {
    if (this.latencies.length === 0) return 0;
    const sorted = [...this.latencies].sort((a, b) => a - b);
    const index = Math.ceil((p / 100) * sorted.length) - 1;
    return sorted[Math.max(0, index)];
  }

  getThroughput() {
    const duration = this.getDuration();
    return duration > 0 ? Math.round(this.published / duration) : 0;
  }

  getDeliveryRate() {
    const duration = this.getDuration();
    return duration > 0 ? Math.round(this.received / duration) : 0;
  }

  getSuccessRate() {
    if (this.published === 0) return 0;
    return Math.round((this.receivedIds.size / this.published) * 100);
  }

  getSummary() {
    return {
      duration: this.getDuration(),
      durationMs: this.getDurationMs(),
      messages: {
        published: this.published,
        received: this.received,
        uniqueReceived: this.getUniqueReceived(),
        duplicates: this.duplicates,
        lost: this.getLost(),
      },
      latency: {
        avg: this.getAvgLatency(),
        p95: this.getPercentile(95),
        p99: this.getPercentile(99),
      },
      performance: {
        throughput: this.getThroughput(),
        deliveryRate: this.getDeliveryRate(),
        successRate: this.getSuccessRate(),
      },
      errors: this.errors.length,
    };
  }

  printSummary(logger, testName) {
    const summary = this.getSummary();

    logger.info(`Duration: ${summary.duration}s`, 'MetricsCollector');
    logger.info('', 'MetricsCollector');
    logger.info('Messages:', 'MetricsCollector');
    logger.info(`  Published: ${summary.messages.published}`, 'MetricsCollector');
    logger.info(`  Received: ${summary.messages.received}`, 'MetricsCollector');
    logger.info(`  Unique Received: ${summary.messages.uniqueReceived}`, 'MetricsCollector');
    logger.info(`  Duplicates: ${summary.messages.duplicates}`, 'MetricsCollector');
    logger.info(`  Lost: ${summary.messages.lost}`, 'MetricsCollector');
    logger.info('', 'MetricsCollector');
    logger.info('Latency:', 'MetricsCollector');
    logger.info(`  Avg: ${summary.latency.avg}ms`, 'MetricsCollector');
    logger.info(`  P95: ${summary.latency.p95}ms`, 'MetricsCollector');
    logger.info(`  P99: ${summary.latency.p99}ms`, 'MetricsCollector');
    logger.info('', 'MetricsCollector');
    logger.info('Performance:', 'MetricsCollector');
    logger.info(`  Throughput: ${summary.performance.throughput} msgs/sec`, 'MetricsCollector');
    logger.info(`  Delivery Rate: ${summary.performance.deliveryRate} msgs/sec`, 'MetricsCollector');
    logger.info(`  Success Rate: ${summary.performance.successRate}%`, 'MetricsCollector');
    logger.info('', 'MetricsCollector');
  }
}

module.exports = MetricsCollector;
