import { useEffect, useState } from "react";
import api from "../../api/client";
import { useUi } from "../../context/ui";

export default function AdminStations() {
  const [stations, setStations] = useState([]);
  const [form, setForm] = useState({
    name: "",
    latitude: "",
    longitude: "",
    dock_capacity: "",
  });
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const { confirm, toast } = useUi();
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

    try {
      await api.post("/stations", {
        name: form.name.trim(),
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
        dock_capacity: Number(form.dock_capacity),
      });

      setForm({ name: "", latitude: "", longitude: "", dock_capacity: "" });
      toast("Station added successfully.");
      await loadStations();
    } catch (err) {
      setError(err.response?.data?.error || "Could not add station.");
    }
  }

  async function deleteStation(station) {
    if (!(await confirm(`Delete "${station.name}"?`))) return;
    setError("");

    try {
      const res = await api.delete(`/stations/${station.station_id}`);
      toast(res.data.deleted
        ? "Station deleted."
        : "Station has ride history, so it was deactivated and hidden from riders.");
      await loadStations();
    } catch (err) {
      setError(err.response?.data?.error || "Could not delete station.");
    }
  }

  const visible = stations.filter((s) =>
    s.name.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <main className="admin-page">
      <h1>Manage Stations</h1>
      <p>View station occupancy and add new rental stations.</p>

      {error && <p role="alert" className="admin-error">{error}</p>}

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
        <div className="table-tools">
          <input type="search" aria-label="Search stations" placeholder="Search by name"
            value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        {loading ? <p>Loading stations...</p> : visible.length === 0 ? (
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
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((station) => (
                  <tr key={station.station_id}>
                    <td>{station.station_id}</td>
                    <td>{station.name}</td>
                    <td>{station.available_bikes}</td>
                    <td>{station.dock_capacity}</td>
                    <td>{station.min_bikes_threshold}</td>
                    <td>{station.max_bikes_threshold}</td>
                    <td>
                      <span className={`badge ${station.is_active ? "ok" : "warn"}`}>
                        {station.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      {station.is_active && (
                        <button className="ride-btn end" onClick={() => deleteStation(station)}>
                          Delete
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