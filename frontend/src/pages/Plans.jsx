import { useCallback, useEffect, useState } from "react";
import api from "../api/client";
import { useUi } from "../context/ui";
import { useLang } from "../context/lang";

const TITLE = { daily: "Daily", weekly: "Weekly", monthly: "Monthly" };
const LENGTH = { daily: "Valid for 24 hours", weekly: "Valid for 7 days", monthly: "Valid for 30 days" };

export default function Plans() {
  const { t, locale } = useLang();
  const { confirm, toast } = useUi();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(
    () => api.get("/subscriptions")
      .then((res) => setData(res.data))
      .catch(() => setError("Could not load plans.")),
    []
  );
  useEffect(() => { load(); }, [load]);

  async function subscribe(plan) {
    if (!(await confirm(t("Subscribe for {price} EGP?", { price: plan.final_price.toFixed(2) }), t("Subscribe")))) return;
    setError("");
    try {
      await api.post("/subscriptions", { pricing_plan_id: plan.pricing_plan_id });
      toast("Subscription started.");
      await load();
    } catch (err) {
      setError(err.response?.data?.error || "Something went wrong.");
    }
  }

  const active = data?.active;
  const student = data?.plans.some((p) => p.rider_category === "student");

  return (
    <main className="browse">
      <div className="page-head">
        <h1>{t("Subscriptions")}</h1>
        <p>{t("Ride as much as you like while your pass is active.")}</p>
      </div>
      {student && <p className="auth-info">{t("Student discount applied to your prices.")}</p>}
      {error && <p role="alert" className="error">{t(error)}</p>}

      {active && (
        <section className="hold">
          <div>
            <strong>{t("Your {type} pass", { type: t(active.duration_type) })}</strong>
            <span>{t("Active until {date}", {
              date: new Date(active.ends_at).toLocaleString(locale, { dateStyle: "medium", timeStyle: "short" }),
            })}</span>
          </div>
        </section>
      )}

      {!data && !error && <div className="skeleton" />}
      {data?.plans.length === 0 && <div className="browse-msg">{t("No plans available right now.")}</div>}

      <ul className="browse-list">
        {data?.plans.map((p) => {
          const saving = p.standard_price > p.final_price
            ? Math.round((1 - p.final_price / p.standard_price) * 100) : 0;
          return (
            <li key={p.pricing_plan_id} className="browse-card plan">
              <div className="card-top">
                <h2>{t(TITLE[p.duration_type])}</h2>
                {saving > 0 && <span className="badge ok">{t("Save {n}%", { n: saving })}</span>}
              </div>
              <p className="price">
                <strong>{t("{n} EGP", { n: p.final_price.toFixed(2) })}</strong>
                {saving > 0 && <s>{p.standard_price.toFixed(2)}</s>}
              </p>
              <p>{t(LENGTH[p.duration_type])}</p>
              <div className="card-actions">
                <button className="btn-gold" disabled={Boolean(active)} onClick={() => subscribe(p)}>
                  {t(active?.pricing_plan_id === p.pricing_plan_id ? "Current" : "Subscribe")}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="muted">{t("Demo payments only. Your default payment method is used.")}</p>
    </main>
  );
}
