import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import api from "../api/client";
import Icon from "./Icon";
import BikeIcon from "./BikeIcon";

const RIDER = [
  ["/stations", "pin", "Stations"],
  ["/ride", "bike", "Ride"],
  ["/history", "clock", "History"],
  ["/wallet", "card", "Wallet"],
  ["/report", "wrench", "Report"],
  ["/profile", "user", "Profile"],
];

const ADMIN = [
  ["/admin/stats", "Dashboard"],
  ["/admin/rides", "Rides and pricing"],
  ["/admin/stations", "Stations"],
  ["/admin/bikes", "Bikes"],
  ["/admin/reports", "Reports"],
  ["/admin/users", "Users"],
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const [unread, setUnread] = useState(0);

  // refresh the bell on every page change
  useEffect(() => {
    if (!user) return;
    api.get("/notifications")
      .then((res) => setUnread(pathname === "/notifications" ? 0 : res.data.filter((n) => !n.read_at).length))
      .catch(() => {});
  }, [user, pathname]);

  if (!user) return null;
  const isAdmin = user.role === "admin";

  return (
    <>
      <header className="nav">
        <Link to="/stations" className="brand"><BikeIcon size={28} /> Smart Bike</Link>
        <nav className="nav-links">
          {RIDER.map(([to, icon, label]) => (
            <NavLink key={to} to={to}><Icon name={icon} />{label}</NavLink>
          ))}
          {isAdmin && (
            <Link to="/admin/stats" className={pathname.startsWith("/admin") ? "active" : ""}>
              <Icon name="chart" />Admin
            </Link>
          )}
        </nav>
        <Link to="/notifications" className="bell" aria-label={`Notifications, ${unread} unread`}>
          <Icon name="bell" size={20} />
          {unread > 0 && <span>{unread}</span>}
        </Link>
        <button className="btn-ghost" onClick={logout}>Logout</button>
      </header>
      {isAdmin && pathname.startsWith("/admin") && (
        <nav className="admin-tabs">
          {ADMIN.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}
        </nav>
      )}
    </>
  );
}
