import { useEffect, useState } from "react";
import api from "../../api/client";
import { useLang } from "../../context/lang";

export default function AdminRatings() {
  const { t, locale } = useLang();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/admin/ratings")
      .then((res) => setData(res.data))
      .catch(() => setError("Could not load ratings."));
  }, []);

  return (
    <main className="admin-page">
      <h1>{t("Ratings")}</h1>
      <p>{t("What riders said after their rides.")}</p>
      {error && <p role="alert" className="admin-error">{t(error)}</p>}
      {!data && !error && <div className="skeleton" />}

      {data && (
        <div className="stats">
          <div className="card stat"><strong>{data.average.toFixed(1)}</strong>{t("Average rating")}</div>
          <div className="card stat"><strong>{data.total}</strong>{t("Number of ratings")}</div>
        </div>
      )}
      {data?.total === 0 && <div className="empty">{t("No ratings yet.")}</div>}

      <ul className="rep-list">
        {data?.ratings.map((r) => (
          <li key={r.ride_id} className="rep-item">
            <header>
              <strong><bdi>{r.rider}</bdi></strong>
              <span className="stars-text" dir="ltr" aria-label={t("{n} stars", { n: r.stars })}>
                {"★".repeat(r.stars)}{"☆".repeat(5 - r.stars)}
              </span>
            </header>
            {r.comment && <p dir="auto">{r.comment}</p>}
            <p className="rep-meta">
              {t("Bike {code}", { code: r.bike_code })} · {new Date(r.created_at).toLocaleString(locale)}
            </p>
          </li>
        ))}
      </ul>
    </main>
  );
}
