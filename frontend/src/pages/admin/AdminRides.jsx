import { useCallback, useEffect, useState } from "react";
import api from "../../api/client";
import { useUi } from "../../context/ui";
import { useLang } from "../../context/lang";

export default function AdminRides() {
  const { t, locale } = useLang();
  const [rides, setRides] = useState([]);
  const [price, setPrice] = useState({ base_fare: "", price_per_km: "" });
  const [error, setError] = useState("");
  const { confirm, toast } = useUi();

  const load = useCallback(
    () => api.get("/admin/rides")
      .then((res) => setRides(res.data))
      .catch(() => setError("Could not load rides.")),
    []
  );

  useEffect(() => {
    load();
    api.get("/pricing").then((res) => setPrice(res.data)).catch(() => setError("Could not load prices."));
  }, [load]);

  async function savePrice(e) {
    e.preventDefault();
    setError("");
    try {
      await api.put("/admin/pricing", {
        base_fare: Number(price.base_fare),
        price_per_km: Number(price.price_per_km),
      });
      toast("Prices saved. They apply to new rides.");
    } catch (err) {
      setError(err.response?.data?.error || "Could not save prices.");
    }
  }

  async function end(ride) {
    if (!(await confirm(t("End {rider}'s ride on bike {code}?", { rider: ride.rider, code: ride.bike_code }), "End ride"))) return;
    setError("");
    try {
      await api.post(`/admin/rides/${ride.ride_id}/end`);
      toast("Ride ended. The bike is back at its start station.");
      await load();
    } catch (err) {
      setError(err.response?.data?.error || "Could not end the ride.");
    }
  }

  const input = (name) => ({
    type: "number", min: "0", step: "0.01", required: true,
    value: price[name],
    onChange: (e) => setPrice({ ...price, [name]: e.target.value }),
  });

  return (
    <main className="admin-page">
      <h1>{t("Rides and pricing")}</h1>
      <p>{t("Set the fare and follow every ride.")}</p>
      {error && <p role="alert" className="admin-error">{t(error)}</p>}

      <section className="admin-section">
        <h2>{t("Pricing (EGP)")}</h2>
        <form className="admin-form" onSubmit={savePrice}>
          <label>{t("Unlock fee")}<input {...input("base_fare")} /></label>
          <label>{t("Price per km")}<input {...input("price_per_km")} /></label>
          <button type="submit">{t("Save prices")}</button>
        </form>
      </section>

      <section className="admin-section">
        <h2>{t("Rides")}</h2>
        <div className="admin-table-wrapper">
          <table className="admin-table">
            <thead><tr><th>{t("Rider")}</th><th>{t("Bike")}</th><th>{t("From")}</th><th>{t("To")}</th><th>{t("Started")}</th><th>{t("Km")}</th><th>{t("Cost")}</th><th>{t("Status")}</th><th /></tr></thead>
            <tbody>
              {rides.map((r) => (
                <tr key={r.ride_id}>
                  <td>{r.rider}</td>
                  <td>{r.bike_code}</td>
                  <td>{r.start_station}</td>
                  <td>{r.end_station ?? "—"}</td>
                  <td>{new Date(r.start_time).toLocaleString(locale, { dateStyle: "short", timeStyle: "short" })}</td>
                  <td>{r.distance_m == null ? "—" : (r.distance_m / 1000).toFixed(1)}</td>
                  <td>{r.total_cost == null ? "—" : `${r.total_cost.toFixed(2)}${r.paid ? "" : ` (${t("unpaid")})`}`}</td>
                  <td><span className={`badge ${r.status === "completed" ? "ok" : "warn"}`}>{t(r.status)}</span></td>
                  <td>{r.status === "active" && <button className="ride-btn end" onClick={() => end(r)}>{t("End ride")}</button>}</td>
                </tr>
              ))}
              {rides.length === 0 && <tr><td colSpan={9}>{t("No rides yet.")}</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  );
}
