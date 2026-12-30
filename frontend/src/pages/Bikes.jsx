import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../api/client";

const toList = (body) =>
Array.isArray(body) ? body : body?.data ?? body?.bikes ?? [];

// ONE place to adapt to your API's field names
const normalize = (b) => ({
id: b.bike_id ?? b.id,
label: b.code ?? b.bike_code ?? `Bike #${b.bike_id ?? b.id}`,
stationId: b.station_id ?? b.current_station_id ?? null,
stationName: b.station_name ?? "",
status: String(b.status ?? "").toLowerCase(),
});

export default function Bikes() {
const [params, setParams] = useSearchParams();
const stationFilter = params.get("station");

const [bikes, setBikes] = useState([]);
const [onlyAvailable, setOnlyAvailable] = useState(true);
const [status, setStatus] = useState("loading");
const [error, setError] = useState("");

const load = useCallback(async (signal) => {
setStatus("loading");
try {
const res = await api.get("/bikes", { signal });
setBikes(toList(res.data).map(normalize));
setStatus("ok");
} catch (err) {
if (err.code === "ERR_CANCELED") return;
setError(
!err.response && !navigator.onLine
? "You are offline and no saved bikes are available yet."
: "Could not load bikes."
);
setStatus("error");
}
}, []);

useEffect(() => {
const ctrl = new AbortController();
load(ctrl.signal);
return () => ctrl.abort();
}, [load]);

const visible = useMemo(
() =>
bikes.filter(
(b) =>
(!stationFilter || String(b.stationId) === stationFilter) &&
(!onlyAvailable || b.status === "available")
),
[bikes, stationFilter, onlyAvailable]
);

return (
<main className="browse">
<div className="page-head">
<h1>Bikes</h1>
<p>{status === "ok" ? `${visible.length} shown` : "Loading..."}</p>
</div>

<div className="browse-toolbar">
<label>
<input
type="checkbox"
checked={onlyAvailable}
onChange={(e) => setOnlyAvailable(e.target.checked)}
/>{" "}
Available only
</label>
{stationFilter && (
<button className="badge" onClick={() => setParams({})}>
Station filter ✕
</button>
)}
</div>

{status === "loading" && <div className="browse-list">
<div className="skeleton" /><div className="skeleton" /><div className="skeleton" />
</div>}

{status === "error" && (
<div className="browse-msg error" role="alert">
{error}
<br />
<button className="btn-gold" onClick={() => load()}>Try again</button>
</div>
)}

{status === "ok" && visible.length === 0 && (
<div className="browse-msg">No bikes found.</div>
)}

{status === "ok" && (
<ul className="browse-list">
{visible.map((b) => (
<li key={b.id} className="browse-card">
<div>
<h2>{b.label}</h2>
{b.stationName && <p>{b.stationName}</p>}
<span className={`badge ${b.status === "available" ? "ok" : "warn"}`}>
{b.status || "unknown"}
</span>
</div>
{b.status === "available" && (
<div className="card-actions">
<Link className="btn-gold" to={`/unlock/${b.id}`}>
Unlock
</Link>
</div>
)}
</li>
))}
</ul>
)}
</main>
);
}

