import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import BikeIcon from "./BikeIcon";

const RIDER = [
  ["/stations", "📍", "Stations"],
  ["/ride", "🚲", "Ride"],
  ["/history", "🕘", "History"],
  ["/report", "🛠️", "Report"],
  ["/profile", "👤", "Profile"],
];

const ADMIN = [
  ["/admin/stats", "📊", "Dashboard"],
  ["/admin/stations", "📍", "Stations"],
  ["/admin/bikes", "🚲", "Bikes"],
  ["/admin/reports", "🛠️", "Reports"],
  ["/profile", "👤", "Profile"],
];

export default function Navbar() {
  const { user, logout } = useAuth();
  if (!user) return null;

  const links = user.role === "admin" ? ADMIN : RIDER;

  return (
    <header className="nav">
      <Link to="/" className="brand"><BikeIcon size={28} /> Smart Bike</Link>
      <nav className="nav-links">
        {links.map(([to, icon, label]) => (
          <NavLink key={to} to={to}>
            <span aria-hidden="true">{icon}</span>
            {label}
          </NavLink>
        ))}
      </nav>
      <button className="btn-ghost nav-logout" onClick={logout}>Logout</button>
    </header>
  );
}
