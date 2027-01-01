import { useCallback, useEffect, useState } from "react";
import api from "../../api/client";
import MapPicker from "../../components/MapPicker";
import { useUi } from "../../context/ui";
import { useLang } from "../../context/lang";

const EMPTY = { name: "", latitude: "", longitude: "", dock_capacity: "" };

export default function AdminStations() {
  const { t } = useLang();
  const [stations, setStations] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null); // station_id or null
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const { confirm, toast } = useUi();

  const load = useCallback(
    () => api.get("/stations")
      .then((res) => setStations(res.data))
      .catch((err) => setError(err.response?.data?.error || "Could not load stations."))
      .finally(() => setLoading(false)),
    []
  );

  useEffect(() => { load(); }, [load]);

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const reset = () => { setForm(EMPTY); setEditing(null); };

  const edit = (s) => {
    setEditing(s.station_id);
    setForm({ name: s.name, latitude: s.latitude, longitude: s.longitude, dock_capacity: s.dock_capacity });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  async function run(action, done, fallback) {
    setError("");
    try {
      const res = await action();
      toast(typeof done === "function" ? done(res) : done);
      await load();
      return true;
    } catch (err) {
      setError(err.response?.data?.error || fallback);
      return false;
    }
  }

  async function save(e) {
    e.preventDefault();
    if (form.latitude === "") return setError("Click the map to choose a location.");
    const body = {
      name: form.name.trim(),
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
      dock_capacity: Number(form.dock_capacity),
    };
    const ok = await run(
      () => editing ? api.patch(`/stations/${editing}`, body) : api.post("/stations", body),
      editing ? "Station updated." : "Station added.",
      "Could not save the station."
    );
    if (ok) reset();
  }

  async function remove(s) {
    if (!(await confirm(t("Delete \"{name}\"?", { name: s.name })))) return;
    run(
      () => api.delete(`/stations/${s.station_id}`),
      (res) => res.data.deleted ? "Station deleted." : "Station has history, so it was deactivated.",
      "Could not delete station."
    );
  }

  const activate = (s) => run(
    () => api.patch(`/stations/${s.station_id}`, { is_active: true }),
    "Station is active again.",
    "Could not activate station."
  );

  const visible = stations.filter((s) => s.name.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <main className="admin-page">
      <h1>{t("Manage Stations")}</h1>
      <p>{t("Add, move and edit rental stations.")}</p>
      {error && <p role="alert" className="admin-error">{t(error)}</p>}

      <section className="admin-section">
        <h2>{t(editing ? "Edit station" : "Add a station")}</h2>
        <p className="muted">{t("Click the map to set the location.")}</p>
        <MapPicker latitude={form.latitude} longitude={form.longitude}
          onPick={(latitude, longitude) => setForm((f) => ({ ...f, latitude, longitude }))} />
        <form onSubmit={save} className="admin-form">
          <input name="name" aria-label={t("Station name")} placeholder={t("Station name")} value={form.name} onChange={change} required />
          <input name="dock_capacity" aria-label={t("Dock capacity")} type="number" min="1" placeholder={t("Dock capacity")} value={form.dock_capacity} onChange={change} required />
          <button type="submit">{t(editing ? "Save changes" : "Add station")}</button>
          {editing && <button type="button" className="btn-ghost" onClick={reset}>{t("Cancel")}</button>}
        </form>
      </section>

      <section className="admin-section">
        <h2>{t("All stations")}</h2>
        <div className="table-tools">
          <input type="search" aria-label={t("Search stations")} placeholder={t("Search by name")} value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        {loading ? <p>{t("Loading stations...")}</p> : visible.length === 0 ? <p>{t("No stations found.")}</p> : (
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr><th>{t("Name")}</th><th>{t("Free bikes")}</th><th>{t("Capacity")}</th><th>{t("Status")}</th><th>{t("Actions")}</th></tr>
              </thead>
              <tbody>
                {visible.map((s) => (
                  <tr key={s.station_id}>
                    <td>{s.name}</td>
                    <td>{s.available_bikes}</td>
                    <td>{s.dock_capacity}</td>
                    <td><span className={`badge ${s.is_active ? "ok" : "warn"}`}>{t(s.is_active ? "Active" : "Inactive")}</span></td>
                    <td>
                      <button className="btn-ghost small" onClick={() => edit(s)}>{t("Edit")}</button>{" "}
                      {s.is_active
                        ? <button className="ride-btn end" onClick={() => remove(s)}>{t("Delete")}</button>
                        : <button className="btn-gold small" onClick={() => activate(s)}>{t("Activate")}</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
