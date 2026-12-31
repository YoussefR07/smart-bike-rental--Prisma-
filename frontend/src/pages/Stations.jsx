import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { MapContainer, TileLayer, CircleMarker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import api from "../api/client";
import Icon from "../components/Icon";
import { useLang } from "../context/lang";

// Unwrap [..] | { data: [..] } | { stations: [..] }
const toList = (body) =>
Array.isArray(body) ? body : body?.data ?? body?.stations ?? [];

// ONE place to adapt to your API's field names
const normalize = (s) => ({
id: s.station_id ?? s.id,
name: s.name ?? s.station_name ?? "Station",
address: s.address ?? s.location ?? "",
free: s.available_bikes ?? s.free_bikes ?? s.bikes_available ?? null,
capacity: s.dock_capacity ?? 0,
position: s.latitude != null && s.longitude != null ? [Number(s.latitude), Number(s.longitude)] : null,
});

export default function Stations() {
  const { t } = useLang();
const [stations, setStations] = useState([]);
const [query, setQuery] = useState("");
const [status, setStatus] = useState("loading"); // loading | ok | error
const [error, setError] = useState("");

const load = useCallback(async (signal) => {
setStatus("loading");
try {
const res = await api.get("/stations", { signal });
setStations(toList(res.data).map(normalize));
setStatus("ok");
} catch (err) {
if (err.code === "ERR_CANCELED") return; // component unmounted
setError(
!err.response && !navigator.onLine
? "You are offline and no saved stations are available yet."
: "Could not load stations."
);
setStatus("error");
}
}, []);

useEffect(() => {
const ctrl = new AbortController();
load(ctrl.signal);
return () => ctrl.abort();
}, [load]);

const [favorites, setFavorites] = useState(() => new Set());
const [here, setHere] = useState(null);
const [locating, setLocating] = useState("");

const locate = () => {
setLocating("Finding you...");
if (!navigator.geolocation) return setLocating("Location is not available.");
navigator.geolocation.getCurrentPosition(
({ coords }) => { setHere([coords.latitude, coords.longitude]); setLocating(""); },
() => setLocating("Allow location access to sort by distance.")
);
};

const metresTo = useCallback((s) => {
if (!here || !s.position) return null;
const rad = Math.PI / 180;
return Math.round(6371000 * rad * Math.hypot(
(s.position[1] - here[1]) * Math.cos(here[0] * rad), s.position[0] - here[0]));
}, [here]);

// favorites are optional: if the endpoint fails, stations still work
useEffect(() => {
api.get("/stations/favorites")
.then((res) => setFavorites(new Set(res.data)))
.catch(() => {});
}, []);

const toggleFavorite = async (id) => {
const wasOn = favorites.has(id);
const set = (on) => setFavorites((prev) => {
const next = new Set(prev);
if (on) next.add(id);
else next.delete(id);
return next;
});
set(!wasOn);
try {
await api[wasOn ? "delete" : "put"](`/stations/${id}/favorite`);
} catch {
set(wasOn);
}
};

const visible = useMemo(() => {
const q = query.trim().toLowerCase();
const list = q
? stations.filter((s) => `${s.name} ${s.address}`.toLowerCase().includes(q))
: stations;
// nearest first once we know where you are, otherwise favorites first
return [...list].sort((a, b) => here
? metresTo(a) - metresTo(b)
: favorites.has(b.id) - favorites.has(a.id));
}, [stations, query, favorites, here, metresTo]);

const pins = visible.filter((s) => s.position);
const totalFree = stations.reduce((sum, s) => sum + (s.free ?? 0), 0);

return (
<main className="browse">
<div className="hero">
<h1>{t("Find your ride")}</h1>
<p>{t("Pick a station, unlock a bike and go.")}</p>
{status === "ok" && (
<div className="hero-stats">
<div><strong>{totalFree}</strong><span>{t("bikes free now")}</span></div>
<div><strong>{stations.length}</strong><span>{t("stations")}</span></div>
</div>
)}
</div>

<input
className="browse-search"
type="search"
placeholder={t("Search station")}
value={query}
onChange={(e) => setQuery(e.target.value)}
aria-label={t("Search station")}
/>
<div className="browse-toolbar">
<button className="btn-ghost small" onClick={locate}>{t("Nearest to me")}</button>
<span className="muted">{t(locating)}</span>
</div>

{status === "loading" && (
<div className="browse-list">
<div className="skeleton" /><div className="skeleton" /><div className="skeleton" />
</div>
)}

{status === "error" && (
<div className="browse-msg error" role="alert">
{t(error)}
<br />
<button className="btn-gold" onClick={() => load()}>{t("Try again")}</button>
</div>
)}

{status === "ok" && visible.length === 0 && (
<div className="browse-msg">
{t(query ? "No station matches your search." : "No stations yet.")}
</div>
)}

{status === "ok" && pins.length > 0 && (
<div className="map">
<MapContainer bounds={pins.map((s) => s.position)} boundsOptions={{ padding: [30, 30], maxZoom: 16 }} scrollWheelZoom={false} style={{ height: "100%" }}>
<TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
{pins.map((s) => (
<CircleMarker key={s.id} center={s.position} radius={11}
pathOptions={{ color: "#fff", weight: 3, fillColor: s.free > 0 ? "#B8812A" : "#C8282B", fillOpacity: 1 }}>
<Popup>
<strong>{s.name}</strong><br />
{t("Bikes free: {n}", { n: s.free })}<br />
<Link to={`/bikes?station=${s.id}`}>{t("View bikes")}</Link>
</Popup>
</CircleMarker>
))}
</MapContainer>
</div>
)}

{status === "ok" && (
<ul className="browse-list">
{visible.map((s) => (
<li key={s.id} className="browse-card">
<div className="card-top">
<h2>{s.name}</h2>
<button className={`fav ${favorites.has(s.id) ? "on" : ""}`} onClick={() => toggleFavorite(s.id)}
aria-pressed={favorites.has(s.id)} aria-label={t("Favorite {name}", { name: s.name })}>
<Icon name="star" size={22} fill={favorites.has(s.id) ? "currentColor" : "none"} />
</button>
</div>
{s.address && <p>{s.address}</p>}
{metresTo(s) !== null && <p>{metresTo(s) < 1000 ? t("{n} m away", { n: metresTo(s) }) : t("{n} km away", { n: (metresTo(s) / 1000).toFixed(1) })}</p>}
{s.free !== null && (
<>
<span className={`badge ${s.free > 0 ? "ok" : "warn"}`}>
{t("Bikes free: {n}", { n: s.free })}
</span>
{s.capacity > 0 && (
<div className="meter"><i style={{ width: `${Math.min(100, (s.free / s.capacity) * 100)}%` }} /></div>
)}
</>
)}
<div className="card-actions">
<Link className="btn-gold" to={`/bikes?station=${s.id}`}>{t("View bikes")}</Link>
</div>
</li>
))}
</ul>
)}
</main>
);
}
