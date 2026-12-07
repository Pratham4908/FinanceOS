type Level = "info" | "warn" | "error";

function write(level: Level, message: string) {
  const safeMessage = `[Finance OS] ${message}`;

  if (level === "error") {
    console.error(safeMessage);
  } else if (level === "warn") {
    console.warn(safeMessage);
  } else {
    console.info(safeMessage);
  }
}

export const logger = {
  info: (message: string) => write("info", message),
  warn: (message: string) => write("warn", message),
  error: (message: string) => write("error", message),
};
