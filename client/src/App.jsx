import { useEffect, useState } from "react";
import { request } from "./api.js";

const FILTERS = ["all", "pending", "open", "closed"];
const NEXT = { pending: "open", open: "closed" }; // the only allowed moves

export default function App() {
  const [role, setRole] = useState("recruiter");
  const [applications, setApplications] = useState([]);
  const [filter, setFilter] = useState("all");
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    request("/applications", role)
      .then((body) => setApplications(body.data))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [role]);

  const count = (f) => applications.filter((a) => f === "all" || a.status === f).length;
  const visible = applications.filter((a) => filter === "all" || a.status === filter);
  const selected = applications.find((a) => a.application_id === selectedId);

  async function move(record) {
    setError("");
    try {
      const updated = await request(`/applications/${record.application_id}/status`, role, {
        method: "PATCH",
        body: JSON.stringify({ status: NEXT[record.status] }),
      });
      setApplications((list) =>
        list.map((a) => (a.application_id === updated.application_id ? updated : a))
      );
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <main>
      <header>
        <h1>Recruiter Dashboard</h1>
        <label>
          View as{" "}
          <select value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="recruiter">Recruiter</option>
            <option value="viewer">Viewer</option>
          </select>
        </label>
      </header>

      <p>Demo only: synthetic data and simulated login.</p>

      <nav>
        {FILTERS.map((f) => (
          <button key={f} className={filter === f ? "active" : ""} onClick={() => setFilter(f)}>
            {f} ({count(f)})
          </button>
        ))}
      </nav>

      {error && <p role="alert">{error}</p>}

      <div className="layout">
        <section className="card">
          {loading ? (
            <p>Loading...</p>
          ) : visible.length === 0 ? (
            <p>No applications with this status.</p>
          ) : (
            <table>
              <thead>
                <tr><th>ID</th><th>Role</th><th>Status</th><th>Action</th></tr>
              </thead>
              <tbody>
                {visible.map((a) => (
                  <tr key={a.application_id}>
                    <td>{a.application_id}</td>
                    <td>{a.role}</td>
                    <td><span className={`badge ${a.status}`}>{a.status}</span></td>
                    <td><button onClick={() => setSelectedId(a.application_id)}>Review</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <aside className="card">
          {!selected ? (
            <p>Select an application to review.</p>
          ) : (
            <>
              <h2>{selected.application_id}</h2>
              <p>Role: {selected.role}</p>
              <p>Status: {selected.status}</p>
              <p>Submitted: {selected.submitted_date}</p>
              <p>Reviewer role: {selected.reviewer_role ?? "none"}</p>
              {role !== "recruiter" ? (
                <p>Read-only access.</p>
              ) : NEXT[selected.status] ? (
                <button className="primary" onClick={() => move(selected)}>
                  Move to {NEXT[selected.status]}
                </button>
              ) : (
                <p>This application is closed.</p>
              )}
            </>
          )}
        </aside>
      </div>
    </main>
  );
}
