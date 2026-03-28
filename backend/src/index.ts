import "dotenv/config";
import app from "./app";
import { config } from "./config";
import { prisma } from "./lib/prisma";
import { logger } from "./lib/logger";

async function main() {
  await prisma.$connect();
  logger.info("database_connected");

  const server = app.listen(config.port, () => {
    logger.info("server_started", {
      port: config.port,
      nodeEnv: config.nodeEnv,
      healthcheckUrl: `http://localhost:${config.port}/api/v1/health`,
    });
  });

  let shuttingDown = false;

  const shutdown = async (signal: string) => {
    if (shuttingDown) {
      return;
    }

    shuttingDown = true;
    logger.info("server_shutdown_started", { signal });

    server.close(async (error) => {
      if (error) {
        logger.error("server_close_failed", { signal, error });
        process.exit(1);
      }

      await prisma.$disconnect();
      logger.info("server_shutdown_complete", { signal });
      process.exit(0);
    });
  };

  process.on("SIGINT", () => {
    void shutdown("SIGINT");
  });

  process.on("SIGTERM", () => {
    void shutdown("SIGTERM");
  });
}

main().catch((err) => {
  logger.error("server_start_failed", { error: err });
  process.exit(1);
});
