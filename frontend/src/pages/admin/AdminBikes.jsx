import { useEffect, useState } from "react";
import api from "../../api/client";

const STATUSES = ["available", "maintenance", "reserved", "retired"];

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

  async function deleteBike(bike) {
    if (!window.confirm(`Delete bike ${bike.bike_code}?`)) return;
    setError("");
    setMessage("");

    try {
      const res = await api.delete(`/bikes/${bike.bike_id}`);
      setMessage(res.data.deleted
        ? "Bike deleted."
        : "Bike has history, so it was retired and hidden from riders.");
      await loadData();
    } catch (err) {
      setError(err.response?.data?.error || "Could not delete bike.");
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
            {stations.filter((s) => s.is_active).map((station) => (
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
                  <th>Actions</th>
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
                    <td>
                      {bike.status !== "in_use" && bike.status !== "retired" && (
                        <button className="ride-btn end" onClick={() => deleteBike(bike)}>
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