import { useCallback, useEffect, useState } from "react";
import api from "../../api/client";
import { useUi } from "../../context/ui";
import { useLang } from "../../context/lang";

export default function AdminUsers() {
  const { t } = useLang();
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
      <h1>{t("Users")}</h1>
      <p>{t("Edit accounts, roles and suspensions.")}</p>
      {error && <p role="alert" className="admin-error">{t(error)}</p>}

      {draft && (
        <section className="admin-section">
          <h2>{t("Edit {email}", { email: draft.email })}</h2>
          <form className="admin-form" onSubmit={save}>
            <input aria-label={t("Full name")} placeholder={t("Full name")} required {...field("full_name")} />
            <input aria-label={t("Phone")} placeholder={t("Phone")} {...field("phone")} />
            <select aria-label={t("Role")} {...field("role")}>
              <option value="rider">{t("Rider")}</option><option value="admin">{t("Admin")}</option><option value="company">{t("Company")}</option>
            </select>
            <select aria-label={t("Affiliation")} {...field("affiliation")}>
              <option value="student">{t("Student")}</option><option value="staff">{t("Staff")}</option><option value="other">{t("Other")}</option>
            </select>
            <select aria-label={t("Account status")} {...field("status")}>
              <option value="pending">{t("Pending")}</option><option value="active">{t("Active")}</option><option value="suspended">{t("Suspended")}</option>
            </select>
            <button type="submit">{t("Save changes")}</button>
            <button type="button" className="btn-ghost" onClick={() => setDraft(null)}>{t("Cancel")}</button>
          </form>
        </section>
      )}

      <section className="admin-section">
        <div className="table-tools">
          <input type="search" aria-label={t("Search users")} placeholder={t("Search by name or email")} value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead><tr><th>{t("Name")}</th><th>{t("Email")}</th><th>{t("Role")}</th><th>{t("Status")}</th><th>{t("Actions")}</th></tr></thead>
            <tbody>
              {visible.map((u) => (
                <tr key={u.user_id}>
                  <td>{u.full_name}</td>
                  <td>{u.email}</td>
                  <td>{t(u.role)}</td>
                  <td><span className={`badge ${u.status === "suspended" ? "warn" : "ok"}`}>{t(u.status)}</span></td>
                  <td><button className="btn-ghost small" onClick={() => setDraft(u)}>{t("Edit")}</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
