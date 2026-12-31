import { useEffect, useState } from "react";
import api from "../../api/client";
import { useUi } from "../../context/ui";
import { useLang } from "../../context/lang";

const STATUSES = ["available", "maintenance", "reserved", "retired"];

export default function AdminBikes() {
  const { t } = useLang();
  const [bikes, setBikes] = useState([]);
  const [stations, setStations] = useState([]);
  const [bikeCode, setBikeCode] = useState("");
  const [stationId, setStationId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const { confirm, toast } = useUi();

  async function loadData() {
    try {
      setLoading(true);
      const [bikesRes, stationsRes] = await Promise.all([
        api.get("/bikes"),
        api.get("/stations"),
      ]);
      setBikes(bikesRes.data);
      setStations(stationsRes.data);
    } catch (err) {
      setError(err.response?.data?.error || "Could not load bikes.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  async function addBike(e) {
    e.preventDefault();
    setError("");

    try {
      await api.post("/bikes", {
        bike_code: bikeCode.trim(),
        current_station_id: Number(stationId),
      });
      setBikeCode("");
      setStationId("");
      toast("Bike added successfully.");
      await loadData();
    } catch (err) {
      setError(err.response?.data?.error || "Could not add bike.");
    }
  }

  async function saveBike(e) {
    e.preventDefault();
    setError("");
    try {
      await api.patch(`/bikes/${draft.bike_id}`, {
        bike_code: draft.bike_code.trim(),
        current_station_id: Number(draft.current_station_id) || null,
      });
      setDraft(null);
      toast("Bike updated.");
      await loadData();
    } catch (err) {
      setError(err.response?.data?.error || "Could not update bike.");
    }
  }

  async function changeStatus(id, status) {
    setError("");

    try {
      await api.patch(`/bikes/${id}/status`, { status });
      toast("Bike status updated.");
      await loadData();
    } catch (err) {
      setError(err.response?.data?.error || "Could not update bike.");
    }
  }

  async function deleteBike(bike) {
    if (!(await confirm(t("Delete bike {code}?", { code: bike.bike_code })))) return;
    setError("");

    try {
      const res = await api.delete(`/bikes/${bike.bike_id}`);
      toast(res.data.deleted
        ? "Bike deleted."
        : "Bike has history, so it was retired and hidden from riders.");
      await loadData();
    } catch (err) {
      setError(err.response?.data?.error || "Could not delete bike.");
    }
  }

  const stationName = (id) =>
    stations.find((s) => s.station_id === id)?.name ?? "—";

  const visible = bikes.filter((b) =>
    (statusFilter === "all" || b.status === statusFilter) &&
    `${b.bike_code} ${stationName(b.current_station_id)}`.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <main className="admin-page">
      <h1>{t("Manage Bikes")}</h1>
      <p>{t("View bikes, add new bikes, and manage their statuses.")}</p>

      {error && <p role="alert" className="admin-error">{t(error)}</p>}

      {draft && (
        <section className="admin-section">
          <h2>{t("Edit bike")}</h2>
          <form className="admin-form" onSubmit={saveBike}>
            <input aria-label={t("Bike code")} value={draft.bike_code} maxLength={4} required
              onChange={(e) => setDraft({ ...draft, bike_code: e.target.value })} />
            <select aria-label={t("Station")} value={draft.current_station_id ?? ""}
              onChange={(e) => setDraft({ ...draft, current_station_id: e.target.value })}>
              <option value="">{t("No station")}</option>
              {stations.filter((s) => s.is_active).map((s) => (
                <option key={s.station_id} value={s.station_id}>{s.name}</option>
              ))}
            </select>
            <button type="submit">{t("Save changes")}</button>
            <button type="button" className="btn-ghost" onClick={() => setDraft(null)}>{t("Cancel")}</button>
          </form>
        </section>
      )}

      <section className="admin-section">
        <h2>{t("Add a Bike")}</h2>
        <form onSubmit={addBike} className="admin-form">
          <input
            value={bikeCode}
            onChange={(e) => setBikeCode(e.target.value)}
            placeholder={t("Bike code (4 characters)")}
            minLength={4}
            maxLength={4}
            required
          />

          <select
            value={stationId}
            onChange={(e) => setStationId(e.target.value)}
            required
          >
            <option value="">{t("Choose a station")}</option>
            {stations.filter((s) => s.is_active).map((station) => (
              <option key={station.station_id} value={station.station_id}>
                {station.name}
              </option>
            ))}
          </select>

          <button type="submit">{t("Add Bike")}</button>
        </form>
      </section>

      <section className="admin-section">
        <h2>{t("All Bikes")}</h2>
        <div className="table-tools">
          <input type="search" aria-label={t("Search bikes")} placeholder={t("Search by code or station")}
            value={query} onChange={(e) => setQuery(e.target.value)} />
          <select aria-label={t("Filter by status")} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="all">{t("All statuses")}</option>
            {[...STATUSES, "in_use"].map((s) => (
              <option key={s} value={s}>{t(s)}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <p>{t("Loading bikes...")}</p>
        ) : visible.length === 0 ? (
          <p>{t("No bikes found.")}</p>
        ) : (
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>{t("ID")}</th>
                  <th>{t("Code")}</th>
                  <th>{t("Status")}</th>
                  <th>{t("Station")}</th>
                  <th>{t("Lock")}</th>
                  <th>{t("Update status")}</th>
                  <th>{t("Actions")}</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((bike) => (
                  <tr key={bike.bike_id}>
                    <td>{bike.bike_id}</td>
                    <td>{bike.bike_code}</td>
                    <td>
                      <span className={`badge ${bike.status === "available" ? "ok" : bike.status === "in_use" ? "" : "warn"}`}>
                        {t(bike.status)}
                      </span>
                    </td>
                    <td>{stationName(bike.current_station_id)}</td>
                    <td>{t(bike.lock_state ?? "—")}</td>
                    <td>
                      <select
                        value={bike.status}
                        disabled={bike.status === "in_use"}
                        onChange={(e) =>
                          changeStatus(bike.bike_id, e.target.value)
                        }
                      >
                        <option value={bike.status}>{t(bike.status)}</option>
                        {STATUSES.filter((s) => s !== bike.status).map((s) => (
                          <option key={s} value={s}>{t(s)}</option>
                        ))}
                      </select>
                    </td>
                    <td>
                      {bike.status !== "in_use" && (
                        <button className="btn-ghost small" onClick={() => { setDraft(bike); window.scrollTo({ top: 0, behavior: "smooth" }); }}>
                          {t("Edit")}
                        </button>
                      )}{" "}
                      {bike.status !== "in_use" && bike.status !== "retired" && (
                        <button className="ride-btn end" onClick={() => deleteBike(bike)}>
                          {t("Delete")}
                        </button>
                      )}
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