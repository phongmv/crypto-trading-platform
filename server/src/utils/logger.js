import config from '../config/index.js';

const LogLevel = {
  DEBUG: 'DEBUG',
  INFO: 'INFO',
  WARN: 'WARN',
  ERROR: 'ERROR',
};

const LogLevelValues = {
  DEBUG: 0,
  INFO: 1,
  WARN: 2,
  ERROR: 3,
};

/** Levelled logger (DEBUG < INFO < WARN < ERROR) writing JSON or plain text. */
class Logger {
  /** Read the minimum level from the configuration. */
  constructor() {
    this.level = LogLevelValues[config.logging.level.toUpperCase()] || LogLevelValues.INFO;
  }

  /**
   * Log debug message
   */
  debug(message, data = null) {
    this._log(LogLevel.DEBUG, message, data);
  }

  /**
   * Log info message
   */
  info(message, data = null) {
    this._log(LogLevel.INFO, message, data);
  }

  /**
   * Log warning message
   */
  warn(message, data = null) {
    this._log(LogLevel.WARN, message, data);
  }

  /**
   * Log error message
   */
  error(message, data = null) {
    this._log(LogLevel.ERROR, message, data);
  }

  /**
   * Internal logging function
   */
  _log(level, message, data) {
    const levelValue = LogLevelValues[level];

    // Only log if level is enabled
    if (levelValue < this.level) {
      return;
    }

    const timestamp = new Date().toISOString();
    const logEntry = {
      timestamp,
      level,
      message,
      ...(data && { data }),
    };

    // Format output
    const output = config.logging.format === 'json'
      ? JSON.stringify(logEntry)
      : `[${timestamp}] ${level}: ${message}${data ? ' ' + JSON.stringify(data) : ''}`;

    // Use appropriate console method
    switch (level) {
      case LogLevel.DEBUG:
        console.debug(output);
        break;
      case LogLevel.WARN:
        console.warn(output);
        break;
      case LogLevel.ERROR:
        console.error(output);
        break;
      default:
        console.log(output);
    }
  }

  /**
   * Create a child logger with prefix
   */
  child(prefix) {
    return {
      debug: (msg, data) => this.debug(`[${prefix}] ${msg}`, data),
      info: (msg, data) => this.info(`[${prefix}] ${msg}`, data),
      warn: (msg, data) => this.warn(`[${prefix}] ${msg}`, data),
      error: (msg, data) => this.error(`[${prefix}] ${msg}`, data),
    };
  }
}

export default new Logger();

