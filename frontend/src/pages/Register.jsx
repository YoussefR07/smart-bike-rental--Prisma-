import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import api from "../api/client";
import { useAuth } from "../context/AuthContext";
import BikeIcon from "../components/BikeIcon";
import { useLang } from "../context/lang";
import Toggles from "../components/Toggles";

export default function Register() {
  const { t } = useLang();
  const { user, login } = useAuth();
  const navigate = useNavigate();

  // Field names must match your M3 register endpoint
  const [form, setForm] = useState({
    full_name: "", email: "", password: "", confirm: "", affiliation: "student",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user) return <Navigate to="/stations" replace />;

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const validate = () => {
    if (!/^\S+@\S+\.\S+$/.test(form.email)) return "Enter a valid email.";
    if (form.password.length < 8) return "Password must be at least 8 characters.";
    if (form.password !== form.confirm) return "Passwords do not match.";
    return "";
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    const problem = validate();
    if (problem) return setError(problem);

    setError("");
    setLoading(true);
    try {
      const { confirm, ...payload } = form; // never send confirm to the API
      const res = await api.post("/auth/register", payload);

      // If the API returns a token, log in directly; otherwise go to login
      const token = res.data.token ?? res.data.data?.token;
      if (token && login(token)) {
        navigate("/stations", { replace: true });
      } else {
        navigate("/login", { replace: true, state: { registered: true } });
      }
    } catch (err) {
      if (!err.response) {
        setError(navigator.onLine
          ? "Cannot reach the server. Try again."
          : "You are offline. Registration needs an internet connection.");
      } else if (err.response.status === 409) {
        setError("This email is already registered.");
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
      <Toggles className="corner" />
      <form className="auth-card" onSubmit={onSubmit} noValidate>
        <div className="auth-logo"><BikeIcon size={34} /></div>
        <h1>{t("Create account")}</h1>

        {error && <div className="auth-error" role="alert">{t(error)}</div>}

        <label htmlFor="full_name">{t("Full name")}</label>
        <input id="full_name" name="full_name" autoComplete="name"
          value={form.full_name} onChange={onChange} required />

        <label htmlFor="email">{t("Email")}</label>
        <input id="email" name="email" type="email" autoComplete="email" dir="ltr"
          value={form.email} onChange={onChange} required />

        <label htmlFor="affiliation">{t("I am a")}</label>
        <select id="affiliation" name="affiliation"
          value={form.affiliation} onChange={onChange}>
          <option value="student">{t("Student")}</option>
          <option value="staff">{t("Staff")}</option>
          <option value="other">{t("Other")}</option>
        </select>
        <label htmlFor="password">{t("Password")}</label>
        <input id="password" name="password" type="password"
          autoComplete="new-password"
          value={form.password} onChange={onChange} required />

        <label htmlFor="confirm">{t("Confirm password")}</label>
        <input id="confirm" name="confirm" type="password"
          autoComplete="new-password"
          value={form.confirm} onChange={onChange} required />

        <button type="submit" disabled={loading}>
          {t(loading ? "Creating..." : "Create account")}
        </button>

        <p className="auth-alt">
          {t("Already registered?")} <Link to="/login">{t("Sign in")}</Link>
        </p>
      </form>
    </div>
  );
}