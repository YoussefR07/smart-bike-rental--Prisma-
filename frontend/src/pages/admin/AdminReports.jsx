import { useCallback, useEffect, useMemo, useState } from "react";
import api from "../../api/client";
import { useUi } from "../../context/ui";
import { useLang } from "../../context/lang";

const toList = (body) =>
  Array.isArray(body) ? body : body?.data ?? body?.reports ?? [];

// Columns of the bike_reports table (see reports.service.js)
const normalize = (r) => ({
  id: r.bike_report_id,
  bike: r.bike_id,
  reporter: r.reporter_id,
  type: r.report_type,
  category: r.category,
  description: r.description ?? "",
  status: r.status ?? "open",
  createdAt: r.created_at,
});

// open, assigned, in_progress -> red; resolved -> green; rejected -> grey
const badgeClass = (s) =>
  s === "resolved" ? "done" : s === "rejected" ? "" : "open";

const label = (s) => String(s).replace("_", " ");

export default function AdminReports() {
  const { t, locale } = useLang();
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

  const { toast } = useUi();

  async function setStatus(id, status) {
    try {
      await api.patch(`/reports/${id}`, { status });
      toast("Report updated. The rider was notified.");
      await load();
    } catch {
      toast("Could not update the report.");
    }
  }

  const statuses = useMemo(
    () => [...new Set(reports.map((r) => r.status))],
    [reports]
  );

  const visible = useMemo(() => {
    const list =
      filter === "all" ? reports : reports.filter((r) => r.status === filter);
    return [...list].sort(
      (a, b) => new Date(b.createdAt ?? 0) - new Date(a.createdAt ?? 0)
    );
  }, [reports, filter]);

  return (
    <main className="rep-admin">
      <h1>{t("Reports")}</h1>

      <div className="rep-filter">
        <label>
          {t("Status")}
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">{t("All ({n})", { n: reports.length })}</option>
            {statuses.map((s) => (
              <option key={s} value={s}>
                {t(label(s))}
              </option>
            ))}
          </select>
        </label>
      </div>

      {state === "loading" && <div className="rep-msg">{t("Loading reports...")}</div>}

      {state === "error" && (
        <div className="rep-msg error" role="alert">
          {t("Could not load reports.")}
          <br />
          <button className="rep-btn" onClick={() => load()}>
            {t("Try again")}
          </button>
        </div>
      )}

      {state === "ok" && visible.length === 0 && (
        <div className="rep-msg">{t("No reports.")}</div>
      )}

      {state === "ok" && (
        <ul className="rep-list">
          {visible.map((r) => (
            <li key={r.id} className="rep-item">
              <header>
                <h2>{t("Bike #{n}", { n: r.bike })}</h2>
                <span className={`rep-badge ${badgeClass(r.status)}`}>
                  {t(label(r.status))}
                </span>
              </header>
              <p>{r.description}</p>
              <p>
                <select aria-label={t("Status of report {n}", { n: r.id })} value={r.status} onChange={(e) => setStatus(r.id, e.target.value)}>
                  {["open", "assigned", "in_progress", "resolved", "rejected"].map((s) => (
                    <option key={s} value={s}>{t(label(s))}</option>
                  ))}
                </select>
              </p>
              <p className="rep-meta">
                {t(r.type)} · {t(r.category)}
              </p>
              <p className="rep-meta">
                {t("User #{n}", { n: r.reporter })}
                {r.createdAt && ` · ${new Date(r.createdAt).toLocaleString(locale)}`}
              </p>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}