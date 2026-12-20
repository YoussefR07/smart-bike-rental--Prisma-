import { useEffect, useState } from "react";
import api from "../../../api/client";

export default function AdminReports() {
  const [reports, setReports] = useState([]);
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function loadReports() {
    try {
      setLoading(true);
      const res = await api.get("/reports", {
        params: status ? { status } : {},
      });
      setReports(res.data);
      setError("");
    } catch (err) {
      setError(err.response?.data?.error || "Could not load reports.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadReports();
  }, [status]);

  return (
    <main className="admin-page">
      <h1>Manage Reports</h1>
      <p>Review reports submitted by bike rental users.</p>

      {error && <p role="alert" className="admin-error">{error}</p>}

      <section className="admin-section">
        <label>
          Filter by status:{" "}
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All reports</option>
            <option value="open">Open</option>
            <option value="resolved">Resolved</option>
          </select>
        </label>
      </section>

      <section className="admin-section">
        <h2>Reports</h2>
        {loading ? <p>Loading reports...</p> : reports.length === 0 ? (
          <p>No reports found.</p>
        ) : (
          <div className="admin-table-wrapper">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Report ID</th>
                  <th>Bike ID</th>
                  <th>Type</th>
                  <th>Category</th>
                  <th>Description</th>
                  <th>Status</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {reports.map((report) => (
                  <tr key={report.bike_report_id}>
                    <td>{report.bike_report_id}</td>
                    <td>{report.bike_id}</td>
                    <td>{report.report_type}</td>
                    <td>{report.category}</td>
                    <td>{report.description}</td>
                    <td>{report.status}</td>
                    <td>{report.created_at ? new Date(report.created_at).toLocaleString() : "—"}</td>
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
