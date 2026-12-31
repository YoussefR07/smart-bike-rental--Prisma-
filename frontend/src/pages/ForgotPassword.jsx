import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../api/client";
import BikeIcon from "../components/BikeIcon";
import Toggles from "../components/Toggles";
import { useLang } from "../context/lang";

export default function ForgotPassword() {
  const { t } = useLang();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await api.post("/auth/forgot-password", { email });
      setSent(true);
    } catch (err) {
      setError(err.response?.data?.error || "Cannot reach the server. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <Toggles className="corner" />
      <form className="auth-card" onSubmit={onSubmit}>
        <div className="auth-logo"><BikeIcon size={34} /></div>
        <h1>{t("Reset password")}</h1>
        {sent ? (
          <div className="auth-info" role="status">
            {t("If an account exists for that email, a link is on its way. It works for 30 minutes.")}
          </div>
        ) : (
          <>
            <p className="muted">{t("Enter your email and we will send you a link to choose a new password.")}</p>
            {error && <div className="auth-error" role="alert">{t(error)}</div>}
            <label htmlFor="email">{t("Email")}</label>
            <input id="email" type="email" autoComplete="email" dir="ltr" required
              value={email} onChange={(e) => setEmail(e.target.value)} />
            <button type="submit" disabled={loading || !email}>
              {t(loading ? "Sending..." : "Send reset link")}
            </button>
          </>
        )}
        <p className="auth-alt"><Link to="/login">{t("Back to sign in")}</Link></p>
      </form>
    </div>
  );
}
