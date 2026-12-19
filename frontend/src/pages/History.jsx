import { useEffect, useState } from "react";
import api from "../api/client";

function formatDate(value) {
  if (!value) return "-";
  return new Date(value).toLocaleString();
}

function formatKm(meters) {
  if (meters === null || meters === undefined) return "-";
  return (Number(meters) / 1000).toFixed(1) + " km";
}

export default function History() {
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const res = await api.get("/rentals/history");
        const data = res.data;
        // Accept either a plain array or an object that wraps the list
        const list = Array.isArray(data)
          ? data
          : data.rides || data.history || [];
        setRides(list);
      } catch (err) {
        setError(err.response?.data?.error || "Could not load your ride history.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <p>Loading your rides...</p>;
  if (error) return <p>{error}</p>;
  if (rides.length === 0) {
    return (
      <div>
        <h1>Ride History</h1>
        <p>No rides yet. Unlock a bike to start your first ride.</p>
      </div>
    );
  }

  return (
    <div>
      <h1>Ride History</h1>
      <ul>
        {rides.map((ride) => (
          <li key={ride.ride_id}>
            <strong>Bike {ride.bike_code}</strong> ({ride.status})
            <br />
            {ride.start_station} → {ride.end_station || "in progress"}
            <br />
            {formatDate(ride.start_time)} · {formatKm(ride.distance_m)}
          </li>
        ))}
      </ul>
    </div>
  );
}