// Live smoke test: node tools/smoke.mjs [base-url]
// Checks the public behaviour of the deployed site without signing in and without changing anything.
const base = (process.argv[2] || "https://ielts-6-8.vercel.app").replace(/\/$/, "");
let failed = 0;

async function check(name, fn) {
  try {
    const msg = await fn();
    console.log("PASS", name, msg ? `(${msg})` : "");
  } catch (e) {
    failed++;
    console.log("FAIL", name, "-", e.message);
  }
}
const expect = (cond, msg) => {
  if (!cond) throw new Error(msg);
};
const get = (path, init) => fetch(base + path, { redirect: "manual", ...init });

await check("login page loads", async () => {
  const r = await get("/login");
  expect(r.status === 200, `status ${r.status}`);
});
for (const p of ["/dashboard", "/review", "/mock", "/programme/1/listening", "/profile"]) {
  await check(`${p} requires sign-in`, async () => {
    const r = await get(p);
    expect([302, 303, 307, 308].includes(r.status), `status ${r.status}`);
    expect((r.headers.get("location") || "").includes("/login"), "does not redirect to /login");
  });
}
await check("telegram webhook refuses calls without the secret", async () => {
  const r = await get("/api/telegram/webhook", { method: "POST", body: "{}", headers: { "content-type": "application/json" } });
  expect(r.status === 403 || r.status === 503, `status ${r.status}`);
});
await check("telegram cron refuses calls without the secret", async () => {
  const r = await get("/api/telegram/cron");
  expect(r.status === 403, `status ${r.status}`);
});
await check("security headers present", async () => {
  const r = await get("/login");
  expect(r.headers.get("x-content-type-options") === "nosniff", "x-content-type-options missing");
});
await check("listening audio file is served", async () => {
  const r = await get("/audio/listening/library-join.mp3", { method: "HEAD" });
  expect([200, 307, 302].includes(r.status), `status ${r.status}`);
});

console.log(failed ? `\n${failed} check(s) failed` : "\nAll smoke checks passed");
process.exit(failed ? 1 : 0);
