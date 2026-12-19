import { useEffect, useState } from "react";
import api from "../../../api/client";
import DataTable from "../../components/DataTable";

const STATUSES = ["available", "rented", "maintenance"];
const empty = { code: "", station_id: "", status: "available" };
const errMsg = (e) => e.response?.data?.message || e.message;

export default function AdminBikes() {
  const [bikes, setBikes] = useState([]);
  const [stations, setStations] = useState([]);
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