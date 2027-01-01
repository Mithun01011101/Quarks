// Signed-out visitors must never reach the habits or the app page, whichever
// host (Render, Vercel, this PC) is running the server.
// Run: npm test
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { AddressInfo } from "node:net";

// Never touch real data: no database, and a throwaway folder for quarks.json.
delete process.env.DATABASE_URL;
delete process.env.NODE_ENV;
process.env.APP_PASSWORD = "test-password";
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "quarks-gate-"));
process.chdir(tmp);

const { createApp } = await import("../server/app");

const app = createApp();
// Each host adds its app page after createApp(), so it must sit behind the gate.
app.use("*", (_req, res) => {
  res.send("APP PAGE");
});

const server = app.listen(0);
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
const get = (url: string, cookie?: string) =>
  fetch(base + url, { redirect: "manual", headers: cookie ? { cookie } : {} });
const signIn = (password: string) =>
  fetch(`${base}/login`, {
    method: "POST",
    redirect: "manual",
    body: new URLSearchParams({ password }),
  });

try {
  for (const url of ["/", "/index.html", "/anything"]) {
    const res = await get(url);
    assert.equal(res.status, 302, `${url} signed out`);
    assert.equal(res.headers.get("location"), "/login", `${url} signed out`);
  }
  for (const url of ["/api/habits", "/api/today?date=2027-01-01", "/api/export"]) {
    assert.equal((await get(url)).status, 401, `${url} signed out`);
  }
  assert.equal((await get("/healthz")).status, 200, "/healthz stays public");

  const wrong = await signIn("nope");
  assert.equal(wrong.headers.get("location"), "/login?error", "wrong password");
  assert.equal(wrong.headers.get("set-cookie"), null, "wrong password gets no session");

  const right = await signIn("test-password");
  assert.equal(right.headers.get("location"), "/", "right password");
  const cookie = right.headers.get("set-cookie")!.split(";")[0];
  assert.equal(await (await get("/", cookie)).text(), "APP PAGE", "/ signed in");
  const habits = await get("/api/habits", cookie);
  assert.equal(habits.status, 200, "/api/habits signed in");
  assert.deepEqual(await habits.json(), []);

  // In production a missing secret must stop the app, not open it up.
  process.env.NODE_ENV = "production";
  assert.throws(() => createApp(), /DATABASE_URL is not set/);
  process.env.DATABASE_URL = "postgres://unused";
  delete process.env.APP_PASSWORD;
  assert.throws(() => createApp(), /APP_PASSWORD is not set/);

  // Vercel is always production, even if the host doesn't say so.
  delete process.env.NODE_ENV;
  await assert.rejects(import("../server/vercel"), /APP_PASSWORD is not set/);

  console.log("✓ login gate: all checks passed");
} finally {
  server.close();
  process.chdir(os.tmpdir());
  fs.rmSync(tmp, { recursive: true, force: true });
}
