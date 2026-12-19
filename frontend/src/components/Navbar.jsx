import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
    const { user, logout } = useAuth();
    if (!user) return null;

    return (
        <nav style={{
            display: "flex", gap: "1rem", padding: "0.75rem 1rem",
            background: "var(--surface)"
        }}>
            <Link to="/stations">Stations</Link>
            <Link to="/history">History</Link>
            <Link to="/profile">Profile</Link>
            <Link to="/report">Report</Link>
            {user.role === "admin" && <Link to="/admin/stats">Admin</Link>}
            <button onClick={logout} style={{ marginLeft: "auto" }}>Logout</button>
        </nav>
    );
}