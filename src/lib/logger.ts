type LogLevel = "debug" | "info" | "warn" | "error";
type LogMetadata = Record<string, unknown>;

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

function getMinimumLevel(): LogLevel {
  const value = process.env.LOG_LEVEL;

  if (
    value === "debug" ||
    value === "info" ||
    value === "warn" ||
    value === "error"
  ) {
    return value;
  }

  return "info";
}

function writeLog(
  level: LogLevel,
  service: string,
  message: string,
  metadata?: LogMetadata,
) {
  if (LOG_LEVELS[level] < LOG_LEVELS[getMinimumLevel()]) {
    return;
  }

  const entry = {
    timestamp: new Date().toISOString(),
    level,
    service,
    message,
    ...(metadata ? { metadata } : {}),
  };

  const output = JSON.stringify(entry);

  if (level === "error") {
    console.error(output);
    return;
  }

  if (level === "warn") {
    console.warn(output);
    return;
  }

  console.log(output);
}

export function createLogger(service: string) {
  return {
    debug(message: string, metadata?: LogMetadata) {
      writeLog("debug", service, message, metadata);
    },

    info(message: string, metadata?: LogMetadata) {
      writeLog("info", service, message, metadata);
    },

    warn(message: string, metadata?: LogMetadata) {
      writeLog("warn", service, message, metadata);
    },

    error(message: string, metadata?: LogMetadata) {
      writeLog("error", service, message, metadata);
    },
  };
}

export function getErrorMetadata(error: unknown): LogMetadata {
  if (error instanceof Error) {
    return {
      errorType: error.name,
    };
  }

  return {
    errorType: "UnknownError",
  };
}
