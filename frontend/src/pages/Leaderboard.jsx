import { useEffect, useState } from "react";
import api from "../api/client";
import { useLang } from "../context/lang";

export default function Leaderboard() {
  const { t } = useLang();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api.get("/leaderboard")
      .then((res) => setData(res.data))
      .catch(() => setError("Could not load the ranking."));
  }, []);

  const me = data?.me;
  return (
    <main className="page">
      <div className="page-head">
        <h1>{t("Who saved the most CO2 at the university")}</h1>
        <p>{t("10 points for each ride and 10 for each full kilometre.")}</p>
      </div>
      {error && <p role="alert" className="error">{t(error)}</p>}
      {!data && !error && <div className="skeleton" />}

      {me && (
        <div className="stats">
          <div className="card stat"><strong>#{me.rank}</strong>{t("Your rank")}</div>
          <div className="card stat"><strong>{me.points}</strong>{t("Points")}</div>
        </div>
      )}

      {data?.top.length === 0 && <div className="empty">{t("No completed rides yet.")}</div>}
      <ol className="rank-list">
        {data?.top.map((r, i) => (
          <li key={i} className={`rep-item ${r.is_me ? "me" : ""}`}>
            <span className={`rank ${r.rank <= 3 ? "podium" : ""}`}>{r.rank}</span>
            <span className="rank-name">
              <strong><bdi>{r.name}</bdi></strong>
              <small>{t("Rides")}: {r.rides} · {t("Points")}: {r.points}</small>
            </span>
            <span className="rank-co2">
              <strong>{t("{n} g", { n: r.co2_saved_g.toFixed(0) })}</strong>
              <small>{t("CO2 saved")}</small>
            </span>
          </li>
        ))}
      </ol>
    </main>
  );
}
