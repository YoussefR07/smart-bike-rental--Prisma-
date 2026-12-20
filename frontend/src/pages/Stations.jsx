import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/client";
import "./Browse.css";

// Unwrap [..] | { data: [..] } | { stations: [..] }
const toList = (body) =>
Array.isArray(body) ? body : body?.data ?? body?.stations ?? [];

// ONE place to adapt to your API's field names
const normalize = (s) => ({
id: s.station_id ?? s.id,
name: s.name ?? s.station_name ?? "Station",
address: s.address ?? s.location ?? "",
free: s.available_bikes ?? s.free_bikes ?? s.bikes_available ?? null,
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

const visible = useMemo(() => {
const q = query.trim().toLowerCase();
return q
? stations.filter((s) => `${s.name} ${s.address}`.toLowerCase().includes(q))
: stations;
}, [stations, query]);

return (
<main className="browse">
<h1>Stations</h1>
<input
className="browse-search"
type="search"
placeholder="Search station"
value={query}
onChange={(e) => setQuery(e.target.value)}
aria-label="Search station"
/>

{status === "loading" && <div className="browse-msg">Loading stations...</div>}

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

{status === "ok" && (
<ul className="browse-list">
{visible.map((s) => (
<li key={s.id} className="browse-card">
<div>
<h2>{s.name}</h2>
{s.address && <p>{s.address}</p>}
{s.free !== null && (
<span className={`badge ${s.free > 0 ? "ok" : "warn"}`}>
{s.free} {s.free === 1 ? "bike" : "bikes"} free
</span>
)}
</div>
<Link className="btn-gold" to={`/bikes?station=${s.id}`}>
View bikes
</Link>
</li>
))}
</ul>
)}
</main>
);
}
