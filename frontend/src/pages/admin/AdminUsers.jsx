import { useCallback, useEffect, useState } from "react";
import api from "../../api/client";
import { useUi } from "../../context/ui";

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [query, setQuery] = useState("");
  const [draft, setDraft] = useState(null); // the user being edited
  const [error, setError] = useState("");
  const { toast } = useUi();

  const load = useCallback(
    () => api.get("/admin/users")
      .then((res) => setUsers(res.data))
      .catch(() => setError("Could not load users.")),
    []
  );
  useEffect(() => { load(); }, [load]);

  async function save(e) {
    e.preventDefault();
    setError("");
    const { user_id, full_name, phone, role, status, affiliation } = draft;
    try {
      await api.patch(`/admin/users/${user_id}`, { full_name, phone: phone ?? "", role, status, affiliation });
      setDraft(null);
      toast("User updated. Role changes apply at their next sign-in.");
      await load();
    } catch (err) {
      setError(err.response?.data?.error || "Could not update the user.");
    }
  }

  const field = (name) => ({
    value: draft[name] ?? "",
    onChange: (e) => setDraft({ ...draft, [name]: e.target.value }),
  });

  const visible = users.filter((u) =>
    `${u.full_name} ${u.email}`.toLowerCase().includes(query.trim().toLowerCase()));

  return (
    <main className="admin-page">
      <h1>Users</h1>
      <p>Edit accounts, roles and suspensions.</p>
      {error && <p role="alert" className="admin-error">{error}</p>}

      {draft && (
        <section className="admin-section">
          <h2>Edit {draft.email}</h2>
          <form className="admin-form" onSubmit={save}>
            <input aria-label="Full name" placeholder="Full name" required {...field("full_name")} />
            <input aria-label="Phone" placeholder="Phone" {...field("phone")} />
            <select aria-label="Role" {...field("role")}>
              <option value="rider">Rider</option><option value="admin">Admin</option><option value="company">Company</option>
            </select>
            <select aria-label="Affiliation" {...field("affiliation")}>
              <option value="student">Student</option><option value="staff">Staff</option><option value="other">Other</option>
            </select>
            <select aria-label="Account status" {...field("status")}>
              <option value="pending">Pending</option><option value="active">Active</option><option value="suspended">Suspended</option>
            </select>
            <button type="submit">Save changes</button>
            <button type="button" className="btn-ghost" onClick={() => setDraft(null)}>Cancel</button>
          </form>
        </section>
      )}

      <section className="admin-section">
        <div className="table-tools">
          <input type="search" aria-label="Search users" placeholder="Search by name or email" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {visible.map((u) => (
                <tr key={u.user_id}>
                  <td>{u.full_name}</td>
                  <td>{u.email}</td>
                  <td>{u.role}</td>
                  <td><span className={`badge ${u.status === "suspended" ? "warn" : "ok"}`}>{u.status}</span></td>
                  <td><button className="btn-ghost small" onClick={() => setDraft(u)}>Edit</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
