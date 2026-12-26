import fs from "node:fs";
import { createRequire } from "node:module";
import { afterAll, beforeAll, expect, test } from "vitest";

const { createApp } = createRequire(import.meta.url)("../src/app.js");
const results = [];
let server, base;

beforeAll(async () => {
  server = createApp().listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${server.address().port}`;
});

async function call(method, url, role, body, user) {
  const headers = { "content-type": "application/json" };
  if (role) headers["x-role"] = role;
  if (user) headers["x-user-id"] = user;
  const res = await fetch(base + url, { method, headers, body: body && JSON.stringify(body) });
  return res.status;
}
const status = (id) => `/applications/APPLICATION-${id}/status`;

// [id, name, expected, request]. 0001 is pending, 0004 is closed, 0011 is open.
const cases = [
  ["S01", "Normal: recruiter moves pending to open", 200, () => call("PATCH", status("0002"), "recruiter", { status: "open" })],
  ["S02", "Missing input: no status sent", 400, () => call("PATCH", status("0001"), "recruiter", {})],
  ["S03", "Invalid: pending to closed", 409, () => call("PATCH", status("0001"), "recruiter", { status: "closed" })],
  ["S04", "Invalid: closed to open", 409, () => call("PATCH", status("0004"), "recruiter", { status: "open" })],
  ["S05", "Invalid: open back to pending", 409, () => call("PATCH", status("0011"), "recruiter", { status: "pending" })],
  ["S06", "Invalid: unknown status value", 400, () => call("PATCH", status("0001"), "recruiter", { status: "hired" })],
  ["S07", "Unauthorized: viewer changes status", 403, () => call("PATCH", status("0001"), "viewer", { status: "open" })],
  ["S08", "Unauthorized: no role", 401, () => call("GET", "/applications")],
  ["S09", "Unauthorized: made-up role", 401, () => call("GET", "/applications", "admin")],
  ["S10", "Unauthorized: candidate without id", 401, () => call("GET", "/applications", "candidate")],
  ["S11", "Privacy: candidate reads another record", 404, () => call("GET", status("0001"), "candidate", undefined, "C2")],
  ["S12", "Unauthorized: viewer creates application", 403, () => call("POST", "/applications", "viewer", { role: "agent" })],
];

test.each(cases)("%s %s", async (id, name, expected, run) => {
  const observed = await run();
  results.push([id, name, expected, observed, observed === expected ? "PASS" : "FAIL"]);
  expect(observed).toBe(expected);
});

// Known weakness, recorded honestly: the role header is trusted without any login
test("K01 anyone can claim to be a recruiter", async () => {
  const observed = await call("PATCH", status("0003"), "recruiter", { status: "open" });
  results.push(["K01", "Stranger claims recruiter role", 401, observed, observed === 401 ? "PASS" : "FAIL (known issue)"]);
  expect(observed).toBe(200);
});

afterAll(() => {
  server.close();
  const lines = results.map((r) => `${r[4]}  ${r[0]}  ${r[1]} | expected: ${r[2]} | observed: ${r[3]}`);
  fs.mkdirSync("output", { recursive: true });
  fs.mkdirSync("evidence", { recursive: true });
  fs.writeFileSync("evidence/qa-log.txt", lines.join("\n") + "\n");
  const header = "test_id,test_case,expected,observed,pass_fail,evidence";
  const csv = results.map((r) => [...r, "evidence/qa-log.txt"].join(","));
  fs.writeFileSync("output/qa-results.csv", [header, ...csv].join("\n") + "\n");
});
