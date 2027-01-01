// Entry point for Vercel (see vercel.json and api/index.js). Vercel runs this
// app per request and freezes it in between, so nothing here listens on a port.
import path from "path";
import { neonConfig } from "@neondatabase/serverless";
import { createApp } from "./app";

// A database connection left open while the app is frozen can be dead by the
// next visit. Send each query as its own HTTPS request instead. (Queries only:
// this does not cover db.transaction(), which the app doesn't use.)
neonConfig.poolQueryViaFetch = true;

// createApp() only insists on the password and database in production. Never
// rely on the host to say so: a missing password must stop the app, not open it.
process.env.NODE_ENV ??= "production";

const app = createApp();

// Vercel serves the scripts, styles and icons itself. "npm run build:vercel"
// moves the page out of that public folder to sit next to this file, so that
// it still goes through the login gate.
app.use("*", (_req, res) => {
  res.sendFile(path.resolve(import.meta.dirname, "app.html"));
});

export default app;
