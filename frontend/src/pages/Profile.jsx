import { useEffect, useState } from "react";
import api from "../api/client";
import { useLang } from "../context/lang";

export default function Profile() {
  const { t } = useLang();
  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState(null);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const [me, st] = await Promise.all([
          api.get("/users/me"),
          api.get("/users/me/stats"),
        ]);
        setProfile(me.data);
        setStats(st.data);
        setFullName(me.data.full_name || "");
        setPhone(me.data.phone || "");
      } catch (err) {
        setError(err.response?.data?.error || "Could not load your profile.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  async function handleSave(e) {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const res = await api.patch("/users/me", {
        full_name: fullName.trim(),
        phone: phone.trim(),
      });
      setProfile(res.data);
      setMessage("Profile saved.");
    } catch (err) {
      setError(err.response?.data?.error || "Could not save your changes.");
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <p className="page">{t("Loading your profile...")}</p>;
  if (!profile) return <p className="page error">{t(error || "No profile found.")}</p>;

  return (
    <div className="page">
      <div className="page-head card-top profile-head" style={{ justifyContent: "flex-start" }}>
        <div className="avatar" aria-hidden="true">{(profile.full_name || "?").charAt(0).toUpperCase()}</div>
        <div>
          <h1>{profile.full_name}</h1>
          <p>{profile.email}</p>
        </div>
      </div>

      <form className="card form" onSubmit={handleSave}>
        <label>
          {t("Full name")}
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
        </label>
        <label>
          {t("Phone")}
          <input dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} />
        </label>
        <button className="btn" type="submit" disabled={saving}>
          {t(saving ? "Saving..." : "Save changes")}
        </button>
      </form>

      {message && <p>{t(message)}</p>}
      {error && <p className="error">{t(error)}</p>}

      <h2>{t("My stats")}</h2>
      {!stats || stats.total_rides === 0 ? (
        <p className="muted">
          {t("No rides yet. Your stats will appear after your first ride.")}
        </p>
      ) : (
        <div className="stats">
          <div className="card stat">
            <strong>{stats.total_rides}</strong>{t("Rides")}
          </div>
          <div className="card stat">
            <strong>{stats.total_km.toFixed(1)}</strong>{t("km ridden")}
          </div>
          <div className="card stat">
            <strong>{stats.total_co2_saved_g.toFixed(0)}</strong>{t("g CO2 saved")}
          </div>
          <div className="card stat">
            <strong>{stats.total_kcal.toFixed(0)}</strong>{t("kcal burned")}
          </div>
        </div>
      )}
    </div>
  );
}