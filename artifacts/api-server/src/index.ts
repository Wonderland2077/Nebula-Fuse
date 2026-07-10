import app from "./app";
import { logger } from "./lib/logger";
import { aiRegistry } from "@workspace/ai-providers";

// Initialize AI provider registry — must happen before any request handling.
// Factories check their own env vars; missing secrets are silently skipped.
aiRegistry.initialize({ info: logger.info.bind(logger), warn: logger.warn.bind(logger) });

const rawPort = process.env["PORT"];

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

app.listen(port, (err) => {
  if (err) {
    logger.error({ err }, "Error listening on port");
    process.exit(1);
  }

  logger.info({ port }, "Server listening");
});
