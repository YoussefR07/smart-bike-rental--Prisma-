import { useCallback, useEffect, useState } from "react";
import api from "../../api/client";
import { useUi } from "../../context/ui";
import { useLang } from "../../context/lang";

const EMPTY = { from: "", to: "", count: 1 };

export default function AdminAlerts() {
  const { t } = useLang();
  const { toast } = useUi();
  const [data, setData] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");

  const load = useCallback(
    () => api.get("/admin/alerts")
      .then((res) => {
        setData(res.data);
        // keeps the count on the admin tabs up to date
        window.dispatchEvent(new CustomEvent("station-alerts", { detail: res.data.alerts.length }));
      })
      .catch(() => setError("Could not load alerts.")),
    []
  );
  useEffect(() => { load(); }, [load]);

  async function move(e) {
    e.preventDefault();
    setError("");
    try {
      const res = await api.post("/admin/relocate", {
        from_station_id: Number(form.from),
        to_station_id: Number(form.to),
        count: Number(form.count),
      });
      toast(t("Bikes moved: {n}", { n: res.data.moved }));
      setForm(EMPTY);
      await load();
    } catch (err) {
      setError(err.response?.data?.error || "Could not move the bikes.");
    }
  }

  const prefill = (alert) => {
    setForm({ ...EMPTY, [alert.type === "full" ? "from" : "to"]: String(alert.station_id) });
    document.getElementById("move")?.scrollIntoView({ behavior: "smooth" });
  };

  const picker = (name, label) => (
    <label>{t(label)}
      <select value={form[name]} required onChange={(e) => setForm({ ...form, [name]: e.target.value })}>
        <option value="">{t("Choose a station")}</option>
        {data?.stations.map((s) => (
          <option key={s.station_id} value={s.station_id}>
            {t("{name} ({n} free)", { name: s.name, n: s.available_bikes })}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <main className="admin-page">
      <h1>{t("Station alerts")}</h1>
      <p>{t("Stations that are empty or full, and moving bikes between them.")}</p>
      {error && <p role="alert" className="admin-error">{t(error)}</p>}

      {!data && !error && <div className="skeleton" />}
      {data?.alerts.length === 0 && <div className="empty">{t("All stations are fine.")}</div>}
      <ul className="browse-list">
        {data?.alerts.map((a) => (
          <li key={a.station_id} className="browse-card">
            <div className="card-top">
              <h2>{a.name}</h2>
              <span className="badge warn">{t(a.type === "full" ? "Full" : "Running low")}</span>
            </div>
            <p>{t("{free} free, {docked} of {capacity} docks used", {
              free: a.available_bikes, docked: a.docked_bikes, capacity: a.dock_capacity,
            })}</p>
            <div className="card-actions">
              <button className="btn-gold" onClick={() => prefill(a)}>
                {t(a.type === "full" ? "Move bikes away" : "Move bikes here")}
              </button>
            </div>
          </li>
        ))}
      </ul>

      <section className="admin-section" id="move">
        <h2>{t("Move bikes")}</h2>
        <form className="admin-form" onSubmit={move}>
          {picker("from", "From")}
          {picker("to", "To")}
          <label>{t("Number of bikes")}
            <input type="number" min="1" required value={form.count}
              onChange={(e) => setForm({ ...form, count: e.target.value })} />
          </label>
          <button type="submit">{t("Move")}</button>
        </form>
      </section>
    </main>
  );
}
