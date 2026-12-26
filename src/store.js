const fs = require("fs");
const path = require("path");
const { STATUSES, ROLES } = require("./workflow");

// In-memory store: loaded from the CSV, the file itself is never changed
function createStore() {
  const text = fs.readFileSync(path.join(__dirname, "../data/practice-data.csv"), "utf8");
  const [header, ...lines] = text.trim().split(/\r?\n/);
  const fields = header.split(",");

  const applications = lines.map((line) => {
    const cells = line.split(",");
    const record = Object.fromEntries(fields.map((f, i) => [f, cells[i] ?? ""]));
    if (!STATUSES.includes(record.status) || !ROLES.includes(record.role)) {
      throw new Error(`Invalid seed row: ${line}`);
    }
    return record;
  });

  let lastNumber = Math.max(...applications.map((a) => Number(a.application_id.split("-")[1])));
  const nextId = () => `APPLICATION-${String(++lastNumber).padStart(4, "0")}`;

  return { applications, nextId };
}

module.exports = { createStore };
