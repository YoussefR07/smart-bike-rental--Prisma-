import { useEffect, useState } from "react";
import api from "../../api/client";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer,
} from "recharts";

export default function AdminStats() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/admin/stats")
      .then((res) => setStats(res.data))
      .catch((err) => setError(err.response?.data?.error || "Could not load statistics."))
      .finally(() => setLoading(false));
  }, []);

  const cards = stats ? [
    ["Total Users", stats.total_users],
    ["Total Stations", stats.total_stations],
    ["Total Bikes", stats.total_bikes],
    ["Total Rides", stats.total_rides],
    ["Total Payments", stats.total_payments],
    ["Total Reports", stats.total_reports],
    ["Open Reports", stats.open_reports],
  ] : [];

  return (
    <main className="admin-page">
      <h1>Admin Dashboard</h1>
      <p>Overview of the bike rental system.</p>

      {error && <p role="alert" className="admin-error">{error}</p>}
      {loading ? <p>Loading statistics...</p> : stats && (
        <>
          <section className="admin-stats-grid">
            {cards.map(([label, value]) => (
              <article className="admin-stat-card" key={label}>
                <h2>{label}</h2>
                <p>{Number(value).toLocaleString()}</p>
              </article>
            ))}
          </section>

          <section className="admin-section admin-chart">
            <h2>Rides in the last 14 days</h2>
            <div style={{ width: "100%", height: 280 }}>
              <ResponsiveContainer>
                <BarChart data={stats.rides_by_day ?? []}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="day" />
                  <YAxis allowDecimals={false} width={30} />
                  <Tooltip />
                  <Bar dataKey="rides" fill="#B8812A" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </>
      )}
    </main>
  );
}