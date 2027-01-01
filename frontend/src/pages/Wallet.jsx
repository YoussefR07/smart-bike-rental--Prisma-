import { useCallback, useEffect, useState } from "react";
import api from "../api/client";
import { useUi } from "../context/ui";
import { useLang } from "../context/lang";

export default function Wallet() {
  const { t } = useLang();
  const [methods, setMethods] = useState([]);
  const [form, setForm] = useState({ method_type: "card", brand: "Visa", last4: "" });
  const [error, setError] = useState("");
  const { confirm, toast } = useUi();

  const load = useCallback(
    () => api.get("/payment-methods")
      .then((res) => setMethods(res.data))
      .catch(() => setError("Could not load payment methods.")),
    []
  );
  useEffect(() => { load(); }, [load]);

  async function run(action, done) {
    setError("");
    try {
      await action();
      toast(done);
      await load();
    } catch (err) {
      setError(err.response?.data?.error || "Something went wrong.");
    }
  }

  const add = (e) => {
    e.preventDefault();
    run(async () => {
      await api.post("/payment-methods", form);
      setForm({ ...form, last4: "" });
    }, "Payment method added.");
  };

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  return (
    <main className="page">
      <h1>{t("Payment methods")}</h1>
      <p className="muted">{t("Demo payments only. No real money is charged, and you never enter a full card number.")}</p>
      {error && <p role="alert" className="error">{t(error)}</p>}

      <ul className="rep-list">
        {methods.map((m) => (
          <li className="rep-item card-top" key={m.payment_method_id}>
            <span>{m.method_type === "wallet" ? t("Wallet") : <bdi dir="ltr">{m.brand} •••• {m.last4}</bdi>}</span>
            <span>
              {m.is_default
                ? <span className="badge ok">{t("Default")}</span>
                : <button className="btn-ghost small" onClick={() => run(() => api.put(`/payment-methods/${m.payment_method_id}/default`), "Default changed.")}>{t("Make default")}</button>}{" "}
              <button className="btn-ghost small" onClick={async () => {
                if (await confirm("Remove this payment method?", "Remove")) run(() => api.delete(`/payment-methods/${m.payment_method_id}`), "Removed.");
              }}>{t("Remove")}</button>
            </span>
          </li>
        ))}
        {methods.length === 0 && <li className="empty">{t("No payment methods yet.")}</li>}
      </ul>

      <form className="card form" onSubmit={add}>
        <label>{t("Type")}
          <select name="method_type" value={form.method_type} onChange={change}>
            <option value="card">{t("Card")}</option><option value="wallet">{t("Wallet")}</option>
          </select>
        </label>
        {form.method_type === "card" && (
          <>
            <label>{t("Brand")}
              <select name="brand" value={form.brand} onChange={change}>
                <option>Visa</option><option>Mastercard</option><option>Meeza</option>
              </select>
            </label>
            <label>{t("Last 4 digits")}
              <input name="last4" inputMode="numeric" pattern="\d{4}" maxLength={4} value={form.last4} onChange={change} required />
            </label>
          </>
        )}
        <button className="btn" type="submit">{t("Add")}</button>
      </form>
    </main>
  );
}
