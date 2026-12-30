import { useCallback, useEffect, useState } from "react";
import api from "../../api/client";
import { useUi } from "../../context/ui";

export default function AdminRides() {
  const [rides, setRides] = useState([]);
  const [price, setPrice] = useState({ base_fare: "", price_per_km: "" });
  const [error, setError] = useState("");
  const { confirm, toast } = useUi();

  const load = useCallback(
    () => api.get("/admin/rides")
      .then((res) => setRides(res.data))
      .catch(() => setError("Could not load rides.")),
    []
  );

  useEffect(() => {
    load();
    api.get("/pricing").then((res) => setPrice(res.data)).catch(() => setError("Could not load prices."));
  }, [load]);

  async function savePrice(e) {
    e.preventDefault();
    setError("");
    try {
      await api.put("/admin/pricing", {
        base_fare: Number(price.base_fare),
        price_per_km: Number(price.price_per_km),
      });
      toast("Prices saved. They apply to new rides.");
    } catch (err) {
      setError(err.response?.data?.error || "Could not save prices.");
    }
  }

  async function end(ride) {
    if (!(await confirm(`End ${ride.rider}'s ride on bike ${ride.bike_code}?`, "End ride"))) return;
    setError("");
    try {
      await api.post(`/admin/rides/${ride.ride_id}/end`);
      toast("Ride ended. The bike is back at its start station.");
      await load();
    } catch (err) {
      setError(err.response?.data?.error || "Could not end the ride.");
    }
  }

  const input = (name) => ({
    type: "number", min: "0", step: "0.01", required: true,
    value: price[name],
    onChange: (e) => setPrice({ ...price, [name]: e.target.value }),
  });

  return (
    <main className="admin-page">
      <h1>Rides and pricing</h1>
      <p>Set the fare and follow every ride.</p>
      {error && <p role="alert" className="admin-error">{error}</p>}

      <section className="admin-section">
        <h2>Pricing (EGP)</h2>
        <form className="admin-form" onSubmit={savePrice}>
          <label>Unlock fee<input {...input("base_fare")} /></label>
          <label>Price per km<input {...input("price_per_km")} /></label>
          <button type="submit">Save prices</button>
        </form>
      </section>

      <section className="admin-section">
        <h2>Rides</h2>
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead><tr><th>Rider</th><th>Bike</th><th>From</th><th>To</th><th>Started</th><th>Km</th><th>Cost</th><th>Status</th><th /></tr></thead>
            <tbody>
              {rides.map((r) => (
                <tr key={r.ride_id}>
                  <td>{r.rider}</td>
                  <td>{r.bike_code}</td>
                  <td>{r.start_station}</td>
                  <td>{r.end_station ?? "—"}</td>
                  <td>{new Date(r.start_time).toLocaleString([], { dateStyle: "short", timeStyle: "short" })}</td>
                  <td>{r.distance_m == null ? "—" : (r.distance_m / 1000).toFixed(1)}</td>
                  <td>{r.total_cost == null ? "—" : `${r.total_cost.toFixed(2)}${r.paid ? "" : " (unpaid)"}`}</td>
                  <td><span className={`badge ${r.status === "completed" ? "ok" : "warn"}`}>{r.status}</span></td>
                  <td>{r.status === "active" && <button className="ride-btn end" onClick={() => end(r)}>End ride</button>}</td>
                </tr>
              ))}
              {rides.length === 0 && <tr><td colSpan={9}>No rides yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
