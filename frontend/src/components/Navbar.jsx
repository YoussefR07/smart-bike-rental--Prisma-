import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/client";
import Icon from "./Icon";
import BikeIcon from "./BikeIcon";
import { useLang } from "../context/lang";
import Toggles from "./Toggles";

const RIDER = [
  ["/stations", "pin", "Stations"],
  ["/ride", "bike", "Ride"],
  ["/history", "clock", "History"],
  ["/wallet", "card", "Wallet"],
  ["/plans", "ticket", "Plans"],
  ["/leaderboard", "trophy", "Ranking"],
  ["/report", "wrench", "Report"],
  ["/profile", "user", "Profile"],
];

const ADMIN = [
  ["/admin/stats", "Dashboard"],
  ["/admin/alerts", "Alerts"],
  ["/admin/rides", "Rides and pricing"],
  ["/admin/stations", "Stations"],
  ["/admin/bikes", "Bikes"],
  ["/admin/reports", "Reports"],
  ["/admin/users", "Users"],
  ["/admin/ratings", "Ratings"],
];

export default function Navbar() {
  const { t } = useLang();
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const [unread, setUnread] = useState(0);
  const [alerts, setAlerts] = useState(0);
  const isAdmin = user?.role === "admin";

  useEffect(() => {
    const update = (e) => setAlerts(e.detail);
    window.addEventListener("station-alerts", update);
    return () => window.removeEventListener("station-alerts", update);
  }, []);

  // how many stations need attention, shown on the admin tabs
  useEffect(() => {
    if (!isAdmin) return;
    api.get("/admin/alerts")
      .then((res) => setAlerts(res.data.alerts.length))
      .catch(() => {});
  }, [isAdmin, pathname]);

  // refresh the bell on every page change
  useEffect(() => {
    if (!user) return;
    api.get("/notifications")
      .then((res) => setUnread(pathname === "/notifications" ? 0 : res.data.filter((n) => !n.read_at).length))
      .catch(() => {});
  }, [user, pathname]);

  if (!user) return null;

  return (
    <>
      <header className="nav">
        <Link to="/stations" className="brand"><BikeIcon size={28} /> <span>{t("Smart Bike")}</span></Link>
        <nav className="nav-links">
          {RIDER.map(([to, icon, label]) => (
            <NavLink key={to} to={to}><Icon name={icon} />{t(label)}</NavLink>
          ))}
          {isAdmin && (
            <Link to="/admin/stats" className={pathname.startsWith("/admin") ? "active" : ""}>
              <Icon name="chart" />{t("Admin")}
            </Link>
          )}
        </nav>
        <Link to="/notifications" className="bell" aria-label={t("Notifications, {n} unread", { n: unread })}>
          <Icon name="bell" size={20} />
          {unread > 0 && <span>{unread}</span>}
        </Link>
        <Toggles />
        <button className="btn-ghost" onClick={logout}>{t("Logout")}</button>
      </header>
      {isAdmin && pathname.startsWith("/admin") && (
        <nav className="admin-tabs">
          {ADMIN.map(([to, label]) => (
            <NavLink key={to} to={to}>
              {t(label)}{to === "/admin/alerts" && alerts > 0 && <span className="count">{alerts}</span>}
            </NavLink>
          ))}
        </nav>
      )}
    </>
  );
}
