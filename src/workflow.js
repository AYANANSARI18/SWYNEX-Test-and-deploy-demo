// Workflow rules carried over from Task 01
const STATUSES = ["pending", "open", "closed"];
const ROLES = ["owner", "agent", "requester"];
const ACTORS = ["candidate", "recruiter", "viewer"];

// from -> to -> the only actor who may make this move
const rules = {
  pending: { open: "recruiter" },
  open: { closed: "recruiter" },
  closed: {},
};

module.exports = { STATUSES, ROLES, ACTORS, rules };
