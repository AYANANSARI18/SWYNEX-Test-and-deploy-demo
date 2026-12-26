// @vitest-environment jsdom
import fs from "node:fs";
import { createRequire } from "node:module";
import { afterAll, afterEach, beforeAll, expect, test, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import App from "../client/src/App.jsx";

const { createApp } = createRequire(import.meta.url)("../src/app.js");
const results = [];
let server;

beforeAll(async () => {
  server = createApp().listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const realFetch = globalThis.fetch;
  vi.stubGlobal("fetch", (url, options) => realFetch(base + url, options));
});
afterEach(cleanup);

// Records expected and observed values, then asserts they match
function check(id, name, expected, observed) {
  results.push([id, name, expected, observed, expected === observed ? "PASS" : "FAIL"]);
  expect(observed).toBe(expected);
}

const click = (name) => fireEvent.click(screen.getByRole("button", { name }));
const review = () => fireEvent.click(screen.getAllByRole("button", { name: "Review" })[0]);
const rows = () => screen.queryAllByRole("row").length - 1; // minus header row
async function open() {
  render(<App />);
  await screen.findByText("APPLICATION-0001");
}
const patch = (id, status) =>
  fetch(`/applications/${id}/status`, {
    method: "PATCH",
    headers: { "content-type": "application/json", "x-role": "recruiter" },
    body: JSON.stringify(status ? { status } : {}),
  });

test("T01 pending filter", async () => {
  await open();
  click("pending (10)");
  check("T01", "Normal input: pending filter rows", "10", String(rows()));
});

test("T02 missing status", async () => {
  const res = await patch("APPLICATION-0001");
  check("T02", "Missing input: update without status", "400", String(res.status));
});

test("T03 skip a stage", async () => {
  const res = await patch("APPLICATION-0001", "closed");
  check("T03", "Violation: pending to closed", "409", String(res.status));
});

test("T04 viewer is read-only", async () => {
  await open();
  fireEvent.change(screen.getByRole("combobox"), { target: { value: "viewer" } });
  review();
  const panel = within(screen.getByRole("complementary"));
  check("T04", "Viewer sees no action button", "0", String(panel.queryAllByRole("button").length));
});

test("T05 review and move", async () => {
  await open();
  review();
  click("Move to open");
  await screen.findByRole("button", { name: "Move to closed" });
  const updated = screen.queryByRole("button", { name: "pending (9)" }) ? "9" : "not 9";
  check("T05", "Recruiter moves pending to open: pending count", "9", updated);
});

test("T06 empty filter", async () => {
  const res = await fetch("/applications?status=pending", { headers: { "x-role": "recruiter" } });
  for (const a of (await res.json()).data) await patch(a.application_id, "open");
  await open();
  click("pending (0)");
  const message = screen.queryByText("No applications with this status.") ? "message shown" : "no message";
  check("T06", "Empty filter result", "message shown", message);
});

afterAll(() => {
  server.close();
  const lines = results.map((r) => `${r[4]}  ${r[0]}  ${r[1]} | expected: ${r[2]} | observed: ${r[3]}`);
  const passed = results.filter((r) => r[4] === "PASS").length;
  lines.push("", `${passed} passed, ${results.length - passed} failed`);
  fs.mkdirSync("output", { recursive: true });
  fs.mkdirSync("evidence", { recursive: true });
  fs.writeFileSync("evidence/test-log.txt", lines.join("\n") + "\n");
  const header = "test_id,test_case,expected,observed,pass_fail,evidence";
  const csv = results.map((r) => [...r, "evidence/test-log.txt"].join(","));
  fs.writeFileSync("output/validation-results.csv", [header, ...csv].join("\n") + "\n");
});
