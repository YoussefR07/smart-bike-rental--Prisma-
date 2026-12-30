import { useEffect, useState } from "react";
import api from "../api/client";

export default function Notifications() {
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
      <h1>Notifications</h1>
      {!items ? <div className="skeleton" /> : items.length === 0 ? (
        <div className="empty">Nothing yet.</div>
      ) : (
        <ul className="rep-list">
          {items.map((n) => (
            <li className={`rep-item ${n.read_at ? "" : "unread"}`} key={n.notification_id}>
              <p>{n.body}</p>
              <p className="rep-meta">{new Date(n.sent_at).toLocaleString()}</p>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
