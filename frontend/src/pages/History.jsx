import { useEffect, useState } from "react";
import api from "../api/client";
import { useUi } from "../context/ui";
import { useLang } from "../context/lang";
import RideRating from "../components/RideRating";

function formatDate(value, locale) {
  if (!value) return "-";
  return new Date(value).toLocaleString(locale);
}

function formatKm(meters, t) {
  if (meters === null || meters === undefined) return "-";
  return t("{n} km", { n: (Number(meters) / 1000).toFixed(1) });
}

export default function History() {
  const { t, locale, dir } = useLang();
  const [rides, setRides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const { toast } = useUi();

  async function pay(rideId) {
    try {
      await api.post(`/rides/${rideId}/pay`);
      setRides((list) => list.map((r) => (r.ride_id === rideId ? { ...r, paid: true } : r)));
      toast("Payment successful.");
    } catch (err) {
      toast(err.response?.data?.error || "Payment failed.");
    }
  }

  useEffect(() => {
    async function load() {
      try {
        const res = await api.get("/rentals/history");
        const data = res.data;
        // Accept either a plain array or an object that wraps the list
        const list = Array.isArray(data)
          ? data
        : data.data || data.rides || data.history || [];
        setRides(list);
      } catch (err) {
        setError(err.response?.data?.error || "Could not load your ride history.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <p className="page">{t("Loading your rides...")}</p>;
  if (error) return <p className="page error">{t(error)}</p>;
  if (rides.length === 0) {
    return (
      <div className="page">
        <h1>{t("Ride History")}</h1>
        <p className="muted">
          {t("No rides yet. Unlock a bike to start your first ride.")}
        </p>
      </div>
    );
  }

  return (
    <div className="page">
      <h1>{t("Ride History")}</h1>
      <ul className="ride-list">
        {rides.map((ride) => (
          <li className="card" key={ride.ride_id}>
            <div className="ride-top">
              <span>{t("Bike {code}", { code: ride.bike_code })}</span>
              <span className="badge">{t(ride.status)}</span>
            </div>
            <div>
              <bdi>{ride.start_station}</bdi> {dir === "rtl" ? "←" : "→"} <bdi>{ride.end_station || t("in progress")}</bdi>
            </div>
            <div className="muted">
              {formatDate(ride.start_time, locale)} · {formatKm(ride.distance_m, t)}
            </div>
            {ride.total_cost != null && (
              <div className="card-top">
                <strong>{t("{n} EGP", { n: ride.total_cost.toFixed(2) })}</strong>
                {ride.paid
                  ? <span className="badge ok">{t("Paid")}</span>
                  : <button className="btn-gold small" onClick={() => pay(ride.ride_id)}>{t("Pay now")}</button>}
              </div>
            )}
            {ride.status === "completed" && <RideRating rideId={ride.ride_id} initial={ride.rating} />}
          </li>
        ))}
      </ul>
    </div>
  );
}