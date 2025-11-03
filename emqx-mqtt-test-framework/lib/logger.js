const fs = require('fs');
const path = require('path');

class Logger {
  constructor(config = {}) {
    this.level = config.level || 'info';
    this.enableFile = config.file !== false;
    this.enableConsole = config.console !== false;
    this.logFile = config.logFile || null;
    this.levels = { debug: 0, info: 1, warn: 2, error: 3 };
    this.currentLevel = this.levels[this.level] || 1;

    if (this.logFile && this.enableFile) {
      const dir = path.dirname(this.logFile);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
    }
  }

  setLogFile(filePath) {
    this.logFile = filePath;
    const dir = path.dirname(filePath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  formatMessage(level, message, context = '') {
    const timestamp = new Date().toISOString();
    const levelStr = level.toUpperCase().padEnd(5);
    const contextStr = context ? `[${context}] ` : '';
    return `${timestamp} [${levelStr}] ${contextStr}${message}`;
  }

  log(level, message, context = '') {
    if (this.levels[level] < this.currentLevel) {
      return;
    }

    const formatted = this.formatMessage(level, message, context);

    if (this.enableConsole) {
      console.log(formatted);
    }

    if (this.enableFile && this.logFile) {
      fs.appendFileSync(this.logFile, formatted + '\n');
    }
  }

  debug(message, context) {
    this.log('debug', message, context);
  }

  info(message, context) {
    this.log('info', message, context);
  }

  warn(message, context) {
    this.log('warn', message, context);
  }

  error(message, context) {
    this.log('error', message, context);
  }
}

module.exports = Logger;
