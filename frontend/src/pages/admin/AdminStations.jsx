import { useEffect, useState } from "react";
import api from "../../../api/client";

export default function AdminStations() {
  const [stations, setStations] = useState([]);
  const [form, setForm] = useState({
    name: "",
    latitude: "",
    longitude: "",
    dock_capacity: "",
  });
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  async function loadStations() {
    try {
      setLoading(true);
      const res = await api.get("/stations");
      setStations(res.data);
    } catch (err) {
      setError(err.response?.data?.error || "Could not load stations.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadStations();
  }, []);

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function addStation(e) {
    e.preventDefault();
    setError("");
    setMessage("");

    try {
      await api.post("/stations", {
        name: form.name.trim(),
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        dock_capacity: Number(form.dock_capacity),
      });

      setForm({ name: "", latitude: "", longitude: "", dock_capacity: "" });
      setMessage("Station added successfully.");
      await loadStations();
    } catch (err) {
      setError(err.response?.data?.error || "Could not add station.");
    }
  }

  return (
    <main className="admin-page">
      <h1>Manage Stations</h1>
      <p>View station occupancy and add new rental stations.</p>

      {error && <p role="alert" className="admin-error">{error}</p>}
      {message && <p className="admin-success">{message}</p>}

      <section className="admin-section">
        <h2>Add a Station</h2>
        <form onSubmit={addStation} className="admin-form">
          <input name="name" placeholder="Station name" value={form.name} onChange={handleChange} required />
          <input name="latitude" type="number" step="any" placeholder="Latitude" value={form.latitude} onChange={handleChange} required />
          <input name="longitude" type="number" step="any" placeholder="Longitude" value={form.longitude} onChange={handleChange} required />
          <input name="dock_capacity" type="number" min="1" placeholder="Dock capacity" value={form.dock_capacity} onChange={handleChange} required />
          <button type="submit">Add Station</button>
        </form>
      </section>

      <section className="admin-section">
        <h2>All Stations</h2>
        {loading ? <p>Loading stations...</p> : stations.length === 0 ? (
          <p>No stations found.</p>
        ) : (
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Available Bikes</th>
                  <th>Dock Capacity</th>
                  <th>Minimum</th>
                  <th>Maximum</th>
                  <th>Active</th>
                </tr>
              </thead>
              <tbody>
                {stations.map((station) => (
                  <tr key={station.station_id}>
                    <td>{station.station_id}</td>
                    <td>{station.name}</td>
                    <td>{station.available_bikes}</td>
                    <td>{station.dock_capacity}</td>
                    <td>{station.min_bikes_threshold}</td>
                    <td>{station.max_bikes_threshold}</td>
                    <td>{station.is_active ? "Yes" : "No"}</td>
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
import api from "../../api/client";
import DataTable from "../../components/DataTable";

const empty = { name: "", latitude: "", longitude: "", capacity: "" };
const errMsg = (e) => e.response?.data?.message || e.message;

export default function AdminStations() {
  const [stations, setStations] = useState([]);
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");

  const load = () =>
    api.get("/stations").then((r) => setStations(r.data)).catch((e) => setError(errMsg(e)));
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    const body = {
      ...form,
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
      capacity: Number(form.capacity),
    };
    try {
      if (editingId) await api.patch(`/stations/${editingId}`, body);
      else await api.post("/stations", body);
      setForm(empty);
      setEditingId(null);
      load();
    } catch (err) { setError(errMsg(err)); }
  };

  const remove = async (s) => {
    if (!confirm(`Delete ${s.name}?`)) return;
    try { await api.delete(`/stations/${s.id}`); load(); }
    catch (err) { setError(errMsg(err)); }
  };

  const edit = (s) => {
    setEditingId(s.id);
    setForm({ name: s.name, latitude: s.latitude, longitude: s.longitude, capacity: s.capacity });
  };

  return (
    <div>
      <h2>Stations</h2>
      {error && <p style={{ color: "red" }}>{error}</p>}
      <form onSubmit={submit}>
        {Object.keys(empty).map((k) => (
          <input key={k} placeholder={k} value={form[k]}
            onChange={(e) => setForm({ ...form, [k]: e.target.value })} required />
        ))}
        <button type="submit">{editingId ? "Update" : "Add"} station</button>
        {editingId && (
          <button type="button" onClick={() => { setEditingId(null); setForm(empty); }}>Cancel</button>
        )}
      </form>
      <DataTable
        columns={[
          { key: "name", label: "Name" },
          { key: "latitude", label: "Lat" },
          { key: "longitude", label: "Lng" },
          { key: "capacity", label: "Capacity" },
        ]}
        rows={stations}
        onEdit={edit}
        onDelete={remove}
      />
    </div>
  );
}
