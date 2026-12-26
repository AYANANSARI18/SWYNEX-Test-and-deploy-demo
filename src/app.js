const path = require("path");
const express = require("express");
const { createStore } = require("./store");
const { STATUSES, ROLES, ACTORS, rules } = require("./workflow");

function createApp() {
  const app = express();
  const store = createStore();
  app.use(express.json());

  // Built React dashboard (public files; the data stays behind the role check)
  app.use(express.static(path.join(__dirname, "../dist")));

  // SIMULATED login: the caller states who they are. Not secure, for practice only.
  app.use((req, res, next) => {
    const role = req.get("x-role");
    const id = req.get("x-user-id");
    if (!ACTORS.includes(role) || (role === "candidate" && !id)) {
      return res.status(401).json({ error: "Send x-role, and x-user-id for a candidate" });
    }
    req.user = { role, id };
    next();
  });

  // A candidate can see only their own applications
  const canView = (user, a) => user.role !== "candidate" || a.candidate_id === user.id;
  const find = (req) =>
    store.applications.find((a) => a.application_id === req.params.id && canView(req.user, a));

  // CREATE
  app.post("/applications", (req, res) => {
    if (req.user.role !== "candidate") {
      return res.status(403).json({ error: "Only a candidate can submit" });
    }
    const body = req.body ?? {};
    const extra = Object.keys(body).filter((key) => key !== "role");
    if (extra.length) return res.status(400).json({ error: `Fields not allowed: ${extra.join(", ")}` });
    if (!body.role) return res.status(400).json({ error: "role is missing" });
    if (!ROLES.includes(body.role)) return res.status(400).json({ error: "role is invalid" });

    const record = {
      application_id: store.nextId(),
      role: body.role,
      status: "pending",
      submitted_date: new Date().toISOString(),
      reviewer_role: null, // no reviewer yet
      candidate_id: req.user.id,
    };
    store.applications.push(record);
    res.status(201).json(record);
  });

  // LIST, with optional ?status= filter
  app.get("/applications", (req, res) => {
    const { status } = req.query;
    if (status !== undefined && !STATUSES.includes(status)) {
      return res.status(400).json({ error: "status filter is invalid" });
    }
    const data = store.applications.filter(
      (a) => canView(req.user, a) && (status === undefined || a.status === status)
    );
    res.json({ count: data.length, data });
  });

  // READ STATUS
  app.get("/applications/:id/status", (req, res) => {
    const record = find(req);
    if (!record) return res.status(404).json({ error: "Application not found" });
    res.json({ application_id: record.application_id, status: record.status });
  });

  // CHANGE STATUS
  app.patch("/applications/:id/status", (req, res) => {
    const record = find(req);
    if (!record) return res.status(404).json({ error: "Application not found" });
    if (req.user.role !== "recruiter") {
      return res.status(403).json({ error: "Only a recruiter can change status" });
    }
    const status = req.body?.status;
    if (!status) return res.status(400).json({ error: "status is missing" });
    if (!STATUSES.includes(status)) return res.status(400).json({ error: "status is invalid" });
    if (rules[record.status][status] !== req.user.role) {
      return res.status(409).json({ error: `Cannot move from ${record.status} to ${status}` });
    }
    record.status = status;
    record.reviewer_role = req.user.role;
    res.json(record);
  });

  app.use((req, res) => res.status(404).json({ error: "Route not found" }));
  app.use((err, req, res, next) => {
    const code = err.status || 500;
    res.status(code).json({ error: code === 400 ? "Body is not valid JSON" : "Request failed" });
  });

  return app;
}

module.exports = { createApp };
