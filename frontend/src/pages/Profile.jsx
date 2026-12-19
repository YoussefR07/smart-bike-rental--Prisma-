import { useEffect, useState } from "react";
import api from "../api/client";

export default function Profile() {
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

  if (loading) return <p>Loading your profile...</p>;
  if (!profile) return <p>{error || "No profile found."}</p>;

  return (
    <div>
      <h1>My Profile</h1>
      <p>{profile.email}</p>

      <form onSubmit={handleSave}>
        <label>
          Full name
          <input
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            required
          />
        </label>
        <label>
          Phone
          <input value={phone} onChange={(e) => setPhone(e.target.value)} />
        </label>
        <button type="submit" disabled={saving}>
          {saving ? "Saving..." : "Save changes"}
        </button>
      </form>

      {message && <p>{message}</p>}
      {error && <p>{error}</p>}

      <h2>My stats</h2>
      {!stats || stats.total_rides === 0 ? (
        <p>No rides yet. Your stats will appear after your first ride.</p>
      ) : (
        <ul>
          <li>Rides: {stats.total_rides}</li>
          <li>Distance: {stats.total_km.toFixed(1)} km</li>
          <li>CO2 saved: {stats.total_co2_saved_g.toFixed(0)} g</li>
          <li>Calories burned: {stats.total_kcal.toFixed(0)} kcal</li>
        </ul>
      )}
    </div>
  );
}