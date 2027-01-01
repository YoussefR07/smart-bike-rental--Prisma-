import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { MapContainer, TileLayer, CircleMarker, Polyline, Tooltip, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import api from "../api/client";
import { useLang } from "../context/lang";
import RideRating from "../components/RideRating";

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

// follows the rider; once a destination is picked, shows both
function Follow({ position, target }) {
  const map = useMap();
  useEffect(() => {
    if (position && target) map.fitBounds([position, target], { padding: [40, 40], maxZoom: 17 });
    else if (target) map.setView(target);
    else if (position) map.setView(position);
  }, [position, target, map]);
  return null;
}

// straight-line metres between two [lat, lng] points
function distance([a, b], [c, d]) {
  const rad = Math.PI / 180;
  const x = (d - b) * rad * Math.cos(((a + c) / 2) * rad);
  return Math.hypot(x, (c - a) * rad) * 6371000;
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
  const { t } = useLang();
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

  const [bikePosition, setBikePosition] = useState(null);
  const [myPosition, setMyPosition] = useState(null);
  const [trail, setTrail] = useState([]);
  const [baseFare, setBaseFare] = useState(0);

  useEffect(() => {
    api.get("/pricing").then((res) => setBaseFare(res.data.base_fare)).catch(() => {});
  }, []);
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
          if (lat != null && lng != null) setBikePosition([Number(lat), Number(lng)]);
        })
        .catch(() => {});
    load();
    const timer = setInterval(load, POLL_MS);
    return () => clearInterval(timer);
  }, [rideId, bikeId, summary]);

  // the phone's own GPS: moves the dot and draws the path you took
  useEffect(() => {
    if (!rideId || summary || !navigator.geolocation) return;
    const watch = navigator.geolocation.watchPosition(
      ({ coords }) => {
        const point = [coords.latitude, coords.longitude];
        setMyPosition(point);
        setTrail((path) => [...path, point]);
      },
      () => {}, // permission denied: fall back to the bike's GPS
      { enableHighAccuracy: true, maximumAge: 5000 }
    );
    return () => navigator.geolocation.clearWatch(watch);
  }, [rideId, summary]);

  const position = myPosition ?? bikePosition;
  const coordsOf = (s) => [Number(s.latitude), Number(s.longitude)];
  const open = stations.filter((s) => s.is_active !== false);
  const destination = open.find((s) => String(s.station_id) === stationId);
  // only move the map when the chosen station changes
  const target = useMemo(() => (destination ? coordsOf(destination) : null),
    [destination?.station_id]); // eslint-disable-line react-hooks/exhaustive-deps
  const metres = position && target ? Math.round(distance(position, target)) : null;

  const travelled = Math.round(trail.reduce((sum, p, i) => (i ? sum + distance(trail[i - 1], p) : 0), 0));
  const rate = Number(ride?.unit_price_applied || 0);
  const covered = Boolean(ride?.subscription_id); // free on a subscription
  const estimate = baseFare + (travelled / 1000) * rate;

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
        distance_m: travelled,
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
      [t("{n} km", { n: (Number(summary.distance_m || 0) / 1000).toFixed(1) }), "distance"],
      [t("{n} g", { n: Number(summary.co2_saved_g || 0).toFixed(0) }), "CO2 saved"],
      [`${Number(summary.calories_burned || 0).toFixed(0)}`, "kcal burned"],
      [t("{n} EGP", { n: Number(summary.total_cost || 0).toFixed(2) }), summary.paid ? "paid" : "unpaid"],
    ];
    return (
      <main className="ride-page">
        <div className="page-head">
          <h1>{t("Ride complete")}</h1>
          <p>{t("Your bike is locked and returned.")}</p>
        </div>
        <div className="ride-stats">
          {stats.map(([value, label]) => (
            <div className="ride-stat" key={label}>
              <strong>{value}</strong>
              <span>{t(label)}</span>
            </div>
          ))}
        </div>
        <div className="card">
          <RideRating rideId={summary.ride_id} />
        </div>
        <div className="ride-actions">
          <Link className="ride-btn" to="/history">{t("View ride history")}</Link>
          <Link className="btn-ghost" to="/stations">{t("Back to stations")}</Link>
        </div>
      </main>
    );
  }

  // empty state: no active ride
  if (!rideId) {
    return (
      <main className="ride-page">
        <div className="empty">
          <p>{t("You have no active ride.")}</p>
          <Link className="ride-btn" to="/stations">{t("Find a bike")}</Link>
        </div>
      </main>
    );
  }

  if (loading) return <main className="ride-page"><div className="skeleton" /></main>;

  return (
    <main className="ride-page">
      <div className="timer-card">
        <p>{t("Your ride is live")}</p>
        <Timer since={saved.startedAt} />
        <p>{covered
          ? t("{km} km, included in your subscription", { km: (travelled / 1000).toFixed(2) })
          : t("{km} km, about {cost} EGP", { km: (travelled / 1000).toFixed(2), cost: estimate.toFixed(2) })}</p>
      </div>
      {error && <p role="alert" className="ride-error">{t(error)}</p>}

      <div className="ride-map">
        <MapContainer center={position || DEFAULT_CENTER} zoom={16} style={{ height: "100%" }}>
          <TileLayer
            attribution="&copy; OpenStreetMap contributors"
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {open.map((st) => {
            const chosen = String(st.station_id) === stationId;
            return (
              <CircleMarker key={st.station_id} center={coordsOf(st)} radius={chosen ? 11 : 7}
                eventHandlers={{ click: () => setStationId(String(st.station_id)) }}
                pathOptions={{ color: "#fff", weight: 2, fillColor: chosen ? "#C8282B" : "#111111", fillOpacity: 1 }}>
                <Tooltip permanent={chosen}>{st.name}</Tooltip>
              </CircleMarker>
            );
          })}
          {trail.length > 1 && <Polyline positions={trail} pathOptions={{ color: "#B8812A", weight: 5 }} />}
          {position && target && <Polyline positions={[position, target]} pathOptions={{ color: "#C8282B", dashArray: "8 8" }} />}
          {position && (
            <CircleMarker center={position} radius={10} pathOptions={{ color: "#fff", weight: 3, fillColor: "#B8812A", fillOpacity: 1 }}>
              <Tooltip>{t("You")}</Tooltip>
            </CircleMarker>
          )}
          <Follow position={position} target={target} />
        </MapContainer>
      </div>
      <p className="ride-gps">
        {!position ? t("Allow location access to see yourself on the map.")
          : metres !== null ? t("{name}: about {distance} in a straight line", {
              name: destination.name,
              distance: metres < 1000 ? t("{n} m", { n: metres }) : t("{n} km", { n: (metres / 1000).toFixed(1) }),
            })
          : t("Pick a station below, or tap one on the map.")}
      </p>

      <div className="ride-card card">
        <label htmlFor="end-station">{t("Return the bike to")}</label>
        {stations.length === 0 ? (
          <p>{t("No stations available.")}</p>
        ) : (
          <>
            <select id="end-station" value={stationId} onChange={(e) => setStationId(e.target.value)}>
              <option value="">{t("Choose a station")}</option>
              {stations.map((s) => (
                <option key={s.station_id} value={s.station_id}>{s.name}</option>
              ))}
            </select>
            <button className="ride-btn end block" onClick={handleEnd} disabled={ending}>
              {t(ending ? "Ending..." : "End ride")}
            </button>
          </>
        )}
      </div>
    </main>
  );
}
