import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import Icon from "./Icon";
import BikeIcon from "./BikeIcon";

const RIDER = [
  ["/stations", "pin", "Stations"],
  ["/ride", "bike", "Ride"],
  ["/history", "clock", "History"],
  ["/report", "wrench", "Report"],
  ["/profile", "user", "Profile"],
];

const ADMIN = [
  ["/admin/stats", "chart", "Dashboard"],
  ["/admin/stations", "pin", "Stations"],
  ["/admin/bikes", "bike", "Bikes"],
  ["/admin/reports", "wrench", "Reports"],
  ["/profile", "user", "Profile"],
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
            <Icon name={icon} />
            {label}
          </NavLink>
        ))}
      </nav>
      <button className="btn-ghost nav-logout" onClick={logout}>Logout</button>
    </header>
  );
}
