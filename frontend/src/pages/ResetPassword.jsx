import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../api/client";
import BikeIcon from "../components/BikeIcon";
import Toggles from "../components/Toggles";
import { useLang } from "../context/lang";

export default function ResetPassword() {
  const { t } = useLang();
  const [params] = useSearchParams();
  const token = params.get("token") ?? "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    if (password.length < 8) return setError("Password must be at least 8 characters.");
    if (password !== confirm) return setError("Passwords do not match.");
    setError("");
    setLoading(true);
    try {
      await api.post("/auth/reset-password", { token, password });
      setDone(true);
    } catch (err) {
      setError(err.response?.data?.error || "Cannot reach the server. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <Toggles className="corner" />
      <form className="auth-card" onSubmit={onSubmit} noValidate>
        <div className="auth-logo"><BikeIcon size={34} /></div>
        <h1>{t("Reset password")}</h1>
        {error && <div className="auth-error" role="alert">{t(error)}</div>}
        {done ? (
          <div className="auth-info" role="status">{t("Your password was changed.")}</div>
        ) : !token ? (
          <div className="auth-error" role="alert">{t("This reset link is invalid or has expired")}</div>
        ) : (
          <>
            <label htmlFor="password">{t("New password")}</label>
            <input id="password" type="password" autoComplete="new-password"
              value={password} onChange={(e) => setPassword(e.target.value)} />
            <label htmlFor="confirm">{t("Confirm password")}</label>
            <input id="confirm" type="password" autoComplete="new-password"
              value={confirm} onChange={(e) => setConfirm(e.target.value)} />
            <button type="submit" disabled={loading}>{t(loading ? "Saving..." : "Save new password")}</button>
          </>
        )}
        <p className="auth-alt">
          {!done && <><Link to="/forgot-password">{t("Ask for a new link")}</Link> · </>}
          <Link to="/login">{t("Back to sign in")}</Link>
        </p>
      </form>
    </div>
  );
}
