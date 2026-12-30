import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { MapContainer, TileLayer, CircleMarker, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import api from "../api/client";

const POLL_MS = 5000;
const DEFAULT_CENTER = [30.0444, 31.2357];
const RIDE_KEY = "activeRide";
const SUMMARY_KEY = "rideSummary";

// small safe helpers for sessionStorage (it can fail or be empty)
function readStored(key) {
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}
function writeStored(key, value) {
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage errors
  }
}
function clearStored(key) {
  try {
    sessionStorage.removeItem(key);
  } catch {
    // ignore storage errors
  }
}

// keeps the map centered on the bike
function Recenter({ position }) {
  const map = useMap();
  useEffect(() => {
    if (position) map.setView(position);
  }, [position, map]);
  return null;
}

function errorText(err, fallback) {
  const d = err.response?.data;
  return d?.message || d?.error || fallback;
}

function clock(ms) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

// its own component so only the clock re-renders every second
function Timer({ since }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  return <p className="ride-timer">{clock(now - since)}</p>;
}

export default function Ride() {
  const { state } = useLocation();

  // new ride from Unlock -> save it. Reload -> read it back.
  const [saved] = useState(() => {
    if (state?.ride) {
      // keep the first start time so a reload doesn't reset the timer
      const old = readStored(RIDE_KEY);
      const id = (r) => r?.ride_id ?? r?.id;
      const startedAt = id(old?.ride) === id(state.ride) && old?.startedAt ? old.startedAt : Date.now();
      const value = { ride: state.ride, bikeId: state.bikeId, startedAt };
      clearStored(SUMMARY_KEY);
      writeStored(RIDE_KEY, value);
      return value;
    }
    const stored = readStored(RIDE_KEY);
    return stored && { startedAt: Date.now(), ...stored };
  });

  const ride = saved?.ride;
  const bikeId = saved?.bikeId;
  const rideId = ride?.id ?? ride?.ride_id ?? ride?.rental_id;

  const [position, setPosition] = useState(null);
  const [stations, setStations] = useState([]);
  const [stationId, setStationId] = useState("");
  const [summary, setSummary] = useState(() => readStored(SUMMARY_KEY));
  const [loading, setLoading] = useState(true);
  const [ending, setEnding] = useState(false);
  const [error, setError] = useState("");

  // load stations for the picker
  useEffect(() => {
    if (!rideId || summary) return;
    api
      .get("/stations")
      .then((res) => {
        const list = Array.isArray(res.data) ? res.data : res.data.data;
        setStations(list || []);
      })
      .catch((err) => setError(errorText(err, "Could not load stations.")))
      .finally(() => setLoading(false));
  }, [rideId, summary]);

  // poll the bike location until the ride ends
  useEffect(() => {
    if (!rideId || !bikeId || summary) return;
    const load = () =>
      api
        .get(`/bikes/${bikeId}/location`)
        .then((res) => {
          const d = res.data?.data ?? res.data;
          const lat = d?.latitude ?? d?.lat;
          const lng = d?.longitude ?? d?.lng ?? d?.lon;
          if (lat != null && lng != null) setPosition([Number(lat), Number(lng)]);
        })
        .catch(() => {});
    load();
    const timer = setInterval(load, POLL_MS);
    return () => clearInterval(timer);
  }, [rideId, bikeId, summary]);

  async function handleEnd() {
    if (!stationId) {
      setError("Please choose a station first.");
      return;
    }
    setEnding(true);
    setError("");
    try {
      const res = await api.post(`/rentals/${rideId}/end`, {
        end_station_id: Number(stationId),
      });
      const data = res.data?.data ?? res.data;
      clearStored(RIDE_KEY);
      writeStored(SUMMARY_KEY, data);
      setSummary(data);
    } catch (err) {
      setError(errorText(err, "Could not end the ride. Try again."));
    } finally {
      setEnding(false);
    }
  }

  // summary after ending
  if (summary) {
    const ms = new Date(summary.end_time) - new Date(summary.start_time);
    const stats = [
      [clock(ms || 0), "duration"],
      [`${(Number(summary.distance_m || 0) / 1000).toFixed(1)} km`, "distance"],
      [`${Number(summary.co2_saved_g || 0).toFixed(0)} g`, "CO2 saved"],
      [`${Number(summary.calories_burned || 0).toFixed(0)}`, "kcal burned"],
    ];
    return (
      <main className="ride-page">
        <div className="hero">
          <h1>Nice ride! 🎉</h1>
          <p>Your bike is locked and returned.</p>
        </div>
        <div className="ride-stats">
          {stats.map(([value, label]) => (
            <div className="ride-stat" key={label}>
              <strong>{value}</strong>
              <span>{label}</span>
            </div>
          ))}
        </div>
        <div className="ride-actions">
          <Link className="ride-btn" to="/history">View ride history</Link>
          <Link className="btn-ghost" to="/stations">Back to stations</Link>
        </div>
      </main>
    );
  }

  // empty state: no active ride
  if (!rideId) {
    return (
      <main className="ride-page">
        <div className="empty">
          <p>You have no active ride.</p>
          <Link className="ride-btn" to="/stations">Find a bike</Link>
        </div>
      </main>
    );
  }

  if (loading) return <main className="ride-page"><div className="skeleton" /></main>;

  return (
    <main className="ride-page">
      <div className="hero">
        <p>Your ride is live</p>
        <Timer since={saved.startedAt} />
      </div>
      {error && <p role="alert" className="ride-error">{error}</p>}

      <div className="ride-map">
        <MapContainer center={position || DEFAULT_CENTER} zoom={16} style={{ height: "100%" }}>
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {position && <CircleMarker center={position} radius={10} pathOptions={{ color: "#B8812A", fillOpacity: 0.8 }} />}
          <Recenter position={position} />
        </MapContainer>
      </div>
      {!position && <p className="ride-gps">Waiting for the bike location...</p>}

      <div className="ride-card card">
        <label htmlFor="end-station">Return the bike to</label>
        {stations.length === 0 ? (
          <p>No stations available.</p>
        ) : (
          <>
            <select id="end-station" value={stationId} onChange={(e) => setStationId(e.target.value)}>
              <option value="">Choose a station</option>
              {stations.map((s) => (
                <option key={s.station_id} value={s.station_id}>{s.name}</option>
              ))}
            </select>
            <button className="ride-btn end block" onClick={handleEnd} disabled={ending}>
              {ending ? "Ending..." : "End ride"}
            </button>
          </>
        )}
      </div>
    </main>
  );
}
