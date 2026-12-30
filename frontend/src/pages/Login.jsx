import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import BikeIcon from "../components/BikeIcon";

const homeFor = (user) => (user?.role === "admin" ? "/admin/stats" : "/stations");

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  // Already logged in: skip the form
  if (user) return <Navigate to={homeFor(user)} replace />;

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api.post("/auth/login", form);
      const token = res.data.token ?? res.data.data?.token; // adjust to your API
      if (!token) throw new Error("No token in response");

      const loggedIn = login(token);
      if (!loggedIn) throw new Error("Invalid token received");

      // Send admins to the admin area; riders back to where they were headed
      const from = location.state?.from?.pathname;
      const target =
        loggedIn.role === "admin" ? "/admin/stats" : from || "/stations";
      navigate(target, { replace: true });
    } catch (err) {
      if (!err.response) {
        setError(navigator.onLine
          ? "Cannot reach the server. Try again."
          : "You are offline. Login needs an internet connection.");
      } else if (err.response.status === 401) {
        setError("Wrong email or password.");
      } else if (err.response.status === 400) {
        setError(err.response.data?.message || "Please check your input.");
      } else {
        setError("Something went wrong. Try again later.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <form className="auth-card" onSubmit={onSubmit} noValidate>
        <div className="auth-logo"><BikeIcon size={34} /></div>
        <h1>Sign in</h1>

        {location.state?.registered && (
          <div className="auth-info" role="status">
            Account created. Please sign in.
          </div>
        )}
        {error && <div className="auth-error" role="alert">{error}</div>}

        <label htmlFor="email">Email</label>
        <input id="email" name="email" type="email" autoComplete="email"
          value={form.email} onChange={onChange} required />

        <label htmlFor="password">Password</label>
        <input id="password" name="password" type="password"
          autoComplete="current-password"
          value={form.password} onChange={onChange} required />

        <button type="submit" disabled={loading || !form.email || !form.password}>
          {loading ? "Signing in..." : "Sign in"}
        </button>

        <p className="auth-alt">
          No account? <Link to="/register">Create account</Link>
        </p>
      </form>
    </div>
  );
}