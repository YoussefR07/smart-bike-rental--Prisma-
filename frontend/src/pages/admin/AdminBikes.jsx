import { useEffect, useState } from "react";
import api from "../../../api/client";

const STATUSES = ["available", "maintenance", "reserved", "retired"];
import api from "../../api/client";
import DataTable from "../../components/DataTable";

const STATUSES = ["available", "rented", "maintenance"];
const empty = { code: "", station_id: "", status: "available" };
const errMsg = (e) => e.response?.data?.message || e.message;

export default function AdminBikes() {
  const [bikes, setBikes] = useState([]);
  const [stations, setStations] = useState([]);
  const [bikeCode, setBikeCode] = useState("");
  const [stationId, setStationId] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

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
    setMessage("");

    try {
      await api.post("/bikes", {
        bike_code: bikeCode.trim(),
        current_station_id: Number(stationId),
      });
      setBikeCode("");
      setStationId("");
      setMessage("Bike added successfully.");
      await loadData();
    } catch (err) {
      setError(err.response?.data?.error || "Could not add bike.");
    }
  }

  async function changeStatus(id, status) {
    setError("");
    setMessage("");

    try {
      await api.patch(`/bikes/${id}/status`, { status });
      setMessage("Bike status updated.");
      await loadData();
    } catch (err) {
      setError(err.response?.data?.error || "Could not update bike.");
    }
  }

  return (
    <main className="admin-page">
      <h1>Manage Bikes</h1>
      <p>View bikes, add new bikes, and manage their statuses.</p>

      {error && <p role="alert" className="admin-error">{error}</p>}
      {message && <p className="admin-success">{message}</p>}

      <section className="admin-section">
        <h2>Add a Bike</h2>
        <form onSubmit={addBike} className="admin-form">
          <input
            value={bikeCode}
            onChange={(e) => setBikeCode(e.target.value)}
            placeholder="Bike code (max 4 characters)"
            maxLength={4}
            required
          />

          <select
            value={stationId}
            onChange={(e) => setStationId(e.target.value)}
            required
          >
            <option value="">Choose a station</option>
            {stations.map((station) => (
              <option key={station.station_id} value={station.station_id}>
                {station.name}
              </option>
            ))}
          </select>

          <button type="submit">Add Bike</button>
        </form>
      </section>

      <section className="admin-section">
        <h2>All Bikes</h2>

        {loading ? (
          <p>Loading bikes...</p>
        ) : bikes.length === 0 ? (
          <p>No bikes found.</p>
        ) : (
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Code</th>
                  <th>Status</th>
                  <th>Station</th>
                  <th>Lock</th>
                  <th>Update status</th>
                </tr>
              </thead>
              <tbody>
                {bikes.map((bike) => (
                  <tr key={bike.bike_id}>
                    <td>{bike.bike_id}</td>
                    <td>{bike.bike_code}</td>
                    <td>{bike.status}</td>
                    <td>{bike.current_station_id ?? "—"}</td>
                    <td>{bike.lock_state ?? "—"}</td>
                    <td>
                      <select
                        value={bike.status}
                        disabled={bike.status === "in_use"}
                        onChange={(e) =>
                          changeStatus(bike.bike_id, e.target.value)
                        }
                      >
                        <option value={bike.status}>{bike.status}</option>
                        {STATUSES.filter((s) => s !== bike.status).map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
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
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");

  const load = () =>
    api.get("/bikes").then((r) => setBikes(r.data)).catch((e) => setError(errMsg(e)));
  useEffect(() => {
    load();
    api.get("/stations").then((r) => setStations(r.data)).catch((e) => setError(errMsg(e)));
  }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    const body = { ...form, station_id: Number(form.station_id) };
    try {
      if (editingId) await api.patch(`/bikes/${editingId}`, body);
      else await api.post("/bikes", body);
      setForm(empty);
      setEditingId(null);
      load();
    } catch (err) { setError(errMsg(err)); }
  };

  const remove = async (b) => {
    if (!confirm(`Delete bike ${b.code}?`)) return;
    try { await api.delete(`/bikes/${b.id}`); load(); }
    catch (err) { setError(errMsg(err)); }
  };

  const stationName = (id) => stations.find((s) => s.id === id)?.name ?? id;

  return (
    <div>
      <h2>Bikes</h2>
      {error && <p style={{ color: "red" }}>{error}</p>}
      <form onSubmit={submit}>
        <input placeholder="Bike code" value={form.code}
          onChange={(e) => setForm({ ...form, code: e.target.value })} required />
        <select value={form.station_id}
          onChange={(e) => setForm({ ...form, station_id: e.target.value })} required>
          <option value="">Select station</option>
          {stations.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <select value={form.status}
          onChange={(e) => setForm({ ...form, status: e.target.value })}>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
        <button type="submit">{editingId ? "Update" : "Add"} bike</button>
        {editingId && (
          <button type="button" onClick={() => { setEditingId(null); setForm(empty); }}>Cancel</button>
        )}
      </form>
      <DataTable
        columns={[
          { key: "code", label: "Code" },
          { key: "station_id", label: "Station", render: (b) => stationName(b.station_id) },
          { key: "status", label: "Status" },
        ]}
        rows={bikes}
        onEdit={(b) => {
          setEditingId(b.id);
          setForm({ code: b.code, station_id: b.station_id ?? "", status: b.status });
        }}
        onDelete={remove}
      />
    </div>
  );
}
