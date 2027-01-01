// Entry point for this PC (npm run dev) and Render (npm start): a server that
// keeps running. Vercel uses vercel.ts instead.
import "dotenv/config";
import { createServer } from "http";
import { createApp } from "./app";
import { log } from "./log";
import { setupVite, serveStatic } from "./vite";

(async () => {
  const app = createApp();
  const server = createServer(app);

  // importantly only setup vite in development and after
  // setting up all the other routes so the catch-all route
  // doesn't interfere with the other routes
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  // Cloud hosts assign the port via the PORT env var; default to 5000 locally.
  const port = parseInt(process.env.PORT || "5000", 10);
  server.listen({
    port,
    host: "0.0.0.0",
    // reusePort is not supported on Windows
    ...(process.platform !== "win32" ? { reusePort: true } : {}),
  }, () => {
    log(`serving on port ${port}`);
  });
})();
