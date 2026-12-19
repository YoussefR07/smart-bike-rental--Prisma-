import { useEffect, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, ResponsiveContainer,
} from "recharts";
import api from "../../../api/client";

const errMsg = (e) => e.response?.data?.message || e.message;

export default function AdminStats() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/admin/stats")
      .then((r) => setStats(r.data))
      .catch((e) => setError(errMsg(e)));
  }, []);

  if (error) return <p style={{ color: "red" }}>{error}</p>;
  if (!stats) return <p>Loading...</p>;

  // turns { totalBikes: 20, activeRentals: 4 } into [{ name, value }, ...]
  const data = Object.entries(stats)
    .filter(([, v]) => typeof v === "number")
    .map(([name, value]) => ({ name, value }));

  return (
    <div>
      <h2>Statistics</h2>
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 24 }}>
        {data.map((d) => (
          <div key={d.name} style={{ border: "1px solid #ddd", borderRadius: 8, padding: 16, minWidth: 140 }}>
            <div style={{ fontSize: 28, fontWeight: 700 }}>{d.value}</div>
            <div>{d.name}</div>
          </div>
        ))}
      </div>
      <div style={{ width: "100%", height: 320 }}>
        <ResponsiveContainer>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="name" />
            <YAxis allowDecimals={false} />
            <Tooltip />
            <Bar dataKey="value" fill="#4f46e5" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}