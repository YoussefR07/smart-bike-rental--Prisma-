import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { MapContainer, TileLayer, CircleMarker, Popup } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import api from "../api/client";
import Icon from "../components/Icon";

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
return [...list].sort((a, b) => favorites.has(b.id) - favorites.has(a.id));
}, [stations, query, favorites]);

const pins = visible.filter((s) => s.position);
const totalFree = stations.reduce((sum, s) => sum + (s.free ?? 0), 0);

return (
<main className="browse">
<div className="hero">
<h1>Find your ride</h1>
<p>Pick a station, unlock a bike and go.</p>
{status === "ok" && (
<div className="hero-stats">
<div><strong>{totalFree}</strong><span>bikes free now</span></div>
<div><strong>{stations.length}</strong><span>stations</span></div>
</div>
)}
</div>

<input
className="browse-search"
type="search"
placeholder="Search station"
value={query}
onChange={(e) => setQuery(e.target.value)}
aria-label="Search station"
/>

{status === "loading" && (
<div className="browse-list">
<div className="skeleton" /><div className="skeleton" /><div className="skeleton" />
</div>
)}

{status === "error" && (
<div className="browse-msg error" role="alert">
{error}
<br />
<button className="btn-gold" onClick={() => load()}>Try again</button>
</div>
)}

{status === "ok" && visible.length === 0 && (
<div className="browse-msg">
{query ? "No station matches your search." : "No stations yet."}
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
{s.free} free<br />
<Link to={`/bikes?station=${s.id}`}>View bikes</Link>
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
aria-pressed={favorites.has(s.id)} aria-label={`Favorite ${s.name}`}>
<Icon name="star" size={22} fill={favorites.has(s.id) ? "currentColor" : "none"} />
</button>
</div>
{s.address && <p>{s.address}</p>}
{s.free !== null && (
<>
<span className={`badge ${s.free > 0 ? "ok" : "warn"}`}>
{s.free} {s.free === 1 ? "bike" : "bikes"} free
</span>
{s.capacity > 0 && (
<div className="meter"><i style={{ width: `${Math.min(100, (s.free / s.capacity) * 100)}%` }} /></div>
)}
</>
)}
<div className="card-actions">
<Link className="btn-gold" to={`/bikes?station=${s.id}`}>View bikes</Link>
</div>
</li>
))}
</ul>
)}
</main>
);
}
