import { useEffect, useState } from "react";
import api from "../../../api/client";
import DataTable from "../../components/DataTable";

const errMsg = (e) => e.response?.data?.message || e.message;

export default function AdminReports() {
  const [reports, setReports] = useState([]);
  const [filter, setFilter] = useState("all");
  const [error, setError] = useState("");

  const load = () =>
    api.get("/reports").then((r) => setReports(r.data)).catch((e) => setError(errMsg(e)));
  useEffect(() => { load(); }, []);

  const setStatus = async (r, status) => {
    try { await api.patch(`/reports/${r.id}`, { status }); load(); }
    catch (err) { setError(errMsg(err)); }
  };

  const shown = filter === "all" ? reports : reports.filter((r) => r.status === filter);

  return (
    <div>
      <h2>Reports</h2>
      {error && <p style={{ color: "red" }}>{error}</p>}
      <select value={filter} onChange={(e) => setFilter(e.target.value)}>
        <option value="all">All</option>
        <option value="open">Open</option>
        <option value="resolved">Resolved</option>
      </select>
      <DataTable
        columns={[
          { key: "bike_code", label: "Bike" },
          { key: "description", label: "Issue" },
          { key: "status", label: "Status" },
          {
            key: "act", label: "Action",
            render: (r) => r.status === "open"
              ? <button onClick={() => setStatus(r, "resolved")}>Resolve</button>
              : "-",
          },
        ]}
        rows={shown}
      />
    </div>
  );
}