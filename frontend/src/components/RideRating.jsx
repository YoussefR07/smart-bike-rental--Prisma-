import { useState } from "react";
import api from "../api/client";
import Icon from "./Icon";
import { useLang } from "../context/lang";

// stars + optional comment for a finished ride; read-only once rated
export default function RideRating({ rideId, initial = null, onRated }) {
  const { t } = useLang();
  const [rated, setRated] = useState(initial);
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(e) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api.post(`/rides/${rideId}/rating`, { stars, comment });
      setRated(stars);
      onRated?.(stars);
    } catch (err) {
      setError(err.response?.data?.error || "Could not save your rating.");
    } finally {
      setBusy(false);
    }
  }

  const shown = rated ?? stars;
  return (
    <form className="rating" onSubmit={send}>
      <span className="rating-label">{t(rated ? "Your rating" : "Rate this ride")}</span>
      <div className="stars">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" className={`fav ${n <= shown ? "on" : ""}`}
            disabled={Boolean(rated)} onClick={() => setStars(n)}
            aria-pressed={n === shown} aria-label={t("{n} stars", { n })}>
            <Icon name="star" size={24} fill={n <= shown ? "currentColor" : "none"} />
          </button>
        ))}
      </div>
      {!rated && stars > 0 && (
        <>
          <textarea aria-label={t("Comment (optional)")} placeholder={t("Comment (optional)")}
            maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)} />
          <button type="submit" className="btn-gold small" disabled={busy}>
            {t(busy ? "Sending..." : "Send rating")}
          </button>
        </>
      )}
      {error && <p role="alert" className="error">{t(error)}</p>}
    </form>
  );
}
