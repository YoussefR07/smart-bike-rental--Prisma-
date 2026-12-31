import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useLang } from "../context/lang";

// the held bike with a countdown; onExpire reloads the list
export default function ReservationBanner({ reservation, onCancel, onExpire }) {
  const { t } = useLang();
  // count down from what the server said, so a wrong phone clock doesn't matter
  const [endsAt] = useState(() => Date.now() + reservation.seconds_left * 1000);
  const [now, setNow] = useState(() => Date.now());
  const left = Math.max(0, Math.round((endsAt - now) / 1000));

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (left === 0) onExpire();
  }, [left, onExpire]);

  const time = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  return (
    <section className="hold">
      <div>
        <strong>{t("Bike {code} is held for you", { code: reservation.bike_code })}</strong>
        <span>{t("Time left: {time}", { time })}
          {reservation.station_name && ` · ${reservation.station_name}`}</span>
      </div>
      <div className="card-actions">
        <Link className="btn-gold" to={`/unlock/${reservation.bike_id}`}>{t("Unlock")}</Link>
        <button className="btn-ghost" onClick={onCancel}>{t("Cancel reservation")}</button>
      </div>
    </section>
  );
}
