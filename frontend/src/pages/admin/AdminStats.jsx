import { useEffect, useState } from "react";
import { useLang } from "../../context/lang";
import api from "../../api/client";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer,
} from "recharts";

export default function AdminStats() {
  const { t, locale } = useLang();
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
      <h1>{t("Admin Dashboard")}</h1>
      <p>{t("Overview of the bike rental system.")}</p>

      {error && <p role="alert" className="admin-error">{t(error)}</p>}
      {loading ? <p>{t("Loading statistics...")}</p> : stats && (
        <>
          <section className="admin-stats-grid">
            {cards.map(([label, value]) => (
              <article className="admin-stat-card" key={label}>
                <h2>{t(label)}</h2>
                <p>{Number(value).toLocaleString()}</p>
              </article>
            ))}
          </section>

          <section className="admin-section admin-chart">
            <h2>{t("Rides in the last 14 days")}</h2>
            <div dir="ltr" style={{ width: "100%", height: 280 }}>
              <ResponsiveContainer>
                <BarChart data={(stats.rides_by_day ?? []).map((d) => ({
                  ...d,
                  day: new Date(`${d.date}T00:00`).toLocaleDateString(locale, { day: "2-digit", month: "short" }),
                }))}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="day" />
                  <YAxis allowDecimals={false} width={30} />
                  <Tooltip />
                  <Bar dataKey="rides" name={t("Rides")} fill="#B8812A" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        </>
      )}
    </main>
  );
}