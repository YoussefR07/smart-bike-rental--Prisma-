import { useEffect, useState } from "react";
import api from "../../../api/client";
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