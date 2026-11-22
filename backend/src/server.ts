import { initializePool } from "./db/connection.js";

const PORT = process.env.PORT ?? 5000;

async function startServer() {
  try {
    initializePool();

    const { default: app } = await import("./app.js");

    const { startRecurringJob } = await import("./jobs/recurringJob.js");

    const server = app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      console.log(`Environment: ${process.env.NODE_ENV}`);
    });

    const stopRecurringJob = startRecurringJob();

    const shutdown = (signal: string) => {
      console.log(`\n${signal} received, shutting down...`);
      stopRecurringJob();
      server.close(() => {
        console.log("Server closed");
        process.exit(0);
      });
      setTimeout(() => process.exit(1), 10000);
    };

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

startServer();
