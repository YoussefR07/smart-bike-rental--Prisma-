import { useEffect, useState } from "react";
import api from "../api/client";
import { useLang } from "../context/lang";

export default function Notifications() {
  const { t, locale } = useLang();
  const [items, setItems] = useState(null);

  useEffect(() => {
    api.get("/notifications")
      .then((res) => {
        setItems(res.data);
        return api.post("/notifications/read");
      })
      .catch(() => setItems((old) => old ?? []));
  }, []);

  return (
    <main className="page">
      <h1>{t("Notifications")}</h1>
      {!items ? <div className="skeleton" /> : items.length === 0 ? (
        <div className="empty">{t("Nothing yet.")}</div>
      ) : (
        <ul className="rep-list">
          {items.map((n) => (
            <li className={`rep-item ${n.read_at ? "" : "unread"}`} key={n.notification_id}>
              <p>{t(n.body)}</p>
              <p className="rep-meta">{new Date(n.sent_at).toLocaleString(locale)}</p>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
