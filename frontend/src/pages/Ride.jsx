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

export default function Ride() {
  const { state } = useLocation();

  // new ride from Unlock -> save it. Reload -> read it back.
  const [saved] = useState(() => {
    if (state?.ride) {
      const value = { ride: state.ride, bikeId: state.bikeId };
      clearStored(SUMMARY_KEY);
      writeStored(RIDE_KEY, value);
      return value;
    }
    return readStored(RIDE_KEY);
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
    return (
      <div style={{ padding: 16, maxWidth: 420, margin: "0 auto" }}>
        <h2>Ride summary</h2>
        <dl>
          {Object.entries(summary)
            .filter(([, v]) => v !== null && typeof v !== "object")
            .map(([k, v]) => (
              <div key={k}>
                <dt style={{ fontWeight: 600 }}>{k.replace(/_/g, " ")}</dt>
                <dd style={{ margin: "0 0 8px" }}>{String(v)}</dd>
              </div>
            ))}
        </dl>
        <Link to="/history">View ride history</Link>
      </div>
    );
  }

  // empty state: no active ride
  if (!rideId) {
    return (
      <div style={{ padding: 16 }}>
        <p>You have no active ride.</p>
        <Link to="/stations">Find a bike</Link>
      </div>
    );
  }

  if (loading) return <p style={{ padding: 16 }}>Loading your ride...</p>;

  return (
    <div style={{ padding: 16, maxWidth: 600, margin: "0 auto" }}>
      <h2>Your ride</h2>
      {error && (
        <p role="alert" style={{ color: "var(--color-red)" }}>
          {error}
        </p>
      )}

      <MapContainer
        center={position || DEFAULT_CENTER}
        zoom={16}
        style={{ height: 320, width: "100%" }}
      >
        <TileLayer
          attribution="&copy; OpenStreetMap contributors"
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {position && <CircleMarker center={position} radius={10} />}
        <Recenter position={position} />
      </MapContainer>
      {!position && <p>Waiting for the bike location...</p>}

      <h3>End ride</h3>
      {stations.length === 0 ? (
        <p>No stations available.</p>
      ) : (
        <>
          <select value={stationId} onChange={(e) => setStationId(e.target.value)}>
            <option value="">Choose a station</option>
            {stations.map((s) => (
              <option key={s.station_id} value={s.station_id}>
                {s.name}
              </option>
            ))}
          </select>{" "}
          <button onClick={handleEnd} disabled={ending}>
            {ending ? "Ending..." : "End ride"}
          </button>
        </>
      )}
    </div>
  );
}