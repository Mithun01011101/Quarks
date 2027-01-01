import express, { type Express, type NextFunction, type Request, type Response } from "express";
import { registerRoutes } from "./routes";
import { setupAuth } from "./auth";
import { log } from "./log";

/**
 * The whole server apart from the page itself: login gate, API and error
 * handling. Shared by index.ts (this PC and Render) and vercel.ts (Vercel),
 * which each add the app page afterwards so it stays behind the gate.
 */
export function createApp(): Express {
  // Without these the app silently falls back to local-dev behaviour, which is
  // harmful on a cloud host: no DATABASE_URL -> data goes to quarks.json, which
  // the host wipes; no APP_PASSWORD -> no login gate, so anyone with the URL
  // can read and change everything. Refuse to start.
  if (process.env.NODE_ENV === "production") {
    for (const name of ["DATABASE_URL", "APP_PASSWORD"]) {
      if (!process.env[name]) {
        throw new Error(
          `${name} is not set — refusing to start in production (set it in the host's Environment Variables).`,
        );
      }
    }
  }

  const app = express();
  app.set("trust proxy", 1);
  app.use(express.json());
  app.use(express.urlencoded({ extended: false }));
  setupAuth(app);

  app.use((req, res, next) => {
    const start = Date.now();
    const path = req.path;
    let capturedJsonResponse: Record<string, any> | undefined = undefined;

    const originalResJson = res.json;
    res.json = function (bodyJson, ...args) {
      capturedJsonResponse = bodyJson;
      return originalResJson.apply(res, [bodyJson, ...args]);
    };

    res.on("finish", () => {
      const duration = Date.now() - start;
      if (path.startsWith("/api")) {
        let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
        if (capturedJsonResponse) {
          logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
        }

        if (logLine.length > 80) {
          logLine = logLine.slice(0, 79) + "…";
        }

        log(logLine);
      }
    });

    next();
  });

  registerRoutes(app);

  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    console.error(err);
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    res.status(status).json({ message });
  });

  return app;
}
