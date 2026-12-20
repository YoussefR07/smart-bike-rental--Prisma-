import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../../api/client";
import "../Report.css";

const toList = (body) => (Array.isArray(body) ? body : body?.data ?? body?.reports ?? []);

// ONE place to adapt to your API's report fields
const normalize = (r) => ({
  id: r.report_id ?? r.id,
  bike: r.bike_code ?? r.code ?? `Bike #${r.bike_id}`,
  reporter: r.reporter_name ?? r.full_name ?? r.user_email ?? `User #${r.user_id ?? "?"}`,
  description: r.description ?? "",
  status: String(r.status ?? "open").toLowerCase(),
  createdAt: r.created_at ?? r.reported_at ?? null,
});

export default function AdminReports() {
  const [reports, setReports] = useState([]);
  const [filter, setFilter] = useState("all");
  const [state, setState] = useState("loading"); // loading | ok | error

  const load = useCallback(async (signal) => {
    setState("loading");
    try {
      const res = await api.get("/reports", { signal });
      setReports(toList(res.data).map(normalize));
      setState("ok");
    } catch (err) {
      if (err.code !== "ERR_CANCELED") setState("error");
    }
  }, []);

  useEffect(() => {
    const ctrl = new AbortController();
    load(ctrl.signal);
    return () => ctrl.abort();
  }, [load]);

  // Filter options come from the data, so any status value your schema uses works
  const statuses = useMemo(() => [...new Set(reports.map((r) => r.status))], [reports]);

  const visible = useMemo(() => {
    const list = filter === "all" ? reports : reports.filter((r) => r.status === filter);
    return [...list].sort((a, b) => new Date(b.createdAt ?? 0) - new Date(a.createdAt ?? 0));
  }, [reports, filter]);

  const isOpen = (s) => ["open", "pending", "new"].includes(s);

  return (
    <main className="rep-admin">
      <h1>Damage reports</h1>

      <div className="rep-filter">
        <label>
          Status
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">All ({reports.length})</option>
            {statuses.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </label>
      </div>

      {state === "loading" && <div className="rep-msg">Loading reports...</div>}

      {state === "error" && (
        <div className="rep-msg error" role="alert">
          Could not load reports.<br />
          <button className="rep-btn" onClick={() => load()}>Try again</button>
        </div>
      )}

      {state === "ok" && visible.length === 0 && <div className="rep-msg">No reports.</div>}

      {state === "ok" && (
        <ul className="rep-list">
          {visible.map((r) => (
            <li key={r.id} className="rep-item">
              <header>
                <h2>{r.bike}</h2>
                <span className={`rep-badge ${isOpen(r.status) ? "open" : "done"}`}>{r.status}</span>
              </header>
              <p>{r.description}</p>
              <p className="rep-meta">
                {r.reporter}
                {r.createdAt && ` · ${new Date(r.createdAt).toLocaleString()}`}
              </p>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}