import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api from "../api/client";
import { useLang } from "../context/lang";

const MIN_LEN = 10;
const MAX_LEN = 500;

// Values match the CHECK constraints in schema/01_create_tables.sql
const REPORT_TYPES = [
  { value: "damage", label: "Damage" },
  { value: "malfunction", label: "Malfunction" },
  { value: "theft", label: "Theft" },
  { value: "other", label: "Other" },
];
const CATEGORIES = [
  { value: "brakes", label: "Brakes" },
  { value: "tires", label: "Tires" },
  { value: "chain", label: "Chain" },
  { value: "lights", label: "Lights" },
  { value: "seat", label: "Seat" },
  { value: "frame", label: "Frame" },
  { value: "other", label: "Other" },
];

const toList = (body) =>
  Array.isArray(body) ? body : body?.data ?? body?.bikes ?? [];

// ONE place to adapt to the API's bike fields
const normalize = (b) => ({
  id: b.bike_id ?? b.id,
  label: b.code ?? b.bike_code ?? `Bike #${b.bike_id ?? b.id}`,
});

export default function Report() {
  const { t } = useLang();
  const [params] = useSearchParams(); // /report?bike=7 pre-selects a bike
  const [bikes, setBikes] = useState([]);
  const [bikeId, setBikeId] = useState(params.get("bike") ?? "");
  const [reportType, setReportType] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [loadError, setLoadError] = useState("");
  const [error, setError] = useState("");
  const [state, setState] = useState("idle"); // idle | sending | sent

  useEffect(() => {
    const ctrl = new AbortController();
    api
      .get("/bikes", { signal: ctrl.signal })
      .then((res) => setBikes(toList(res.data).map(normalize)))
      .catch((err) => {
        if (err.code !== "ERR_CANCELED") setLoadError("Could not load the bike list.");
      });
    return () => ctrl.abort();
  }, []);

  const trimmed = description.trim();
  const valid = bikeId && reportType && category && trimmed.length >= MIN_LEN;

  const onSubmit = async (e) => {
    e.preventDefault();
    if (!valid) return;
    if (!navigator.onLine) {
      return setError(
        "You are offline. Reports need an internet connection, please try again later."
      );
    }
    setError("");
    setState("sending");
    try {
      await api.post("/reports", {
        bike_id: Number(bikeId),
        report_type: reportType,
        category,
        description: trimmed,
      });
      setState("sent");
    } catch (err) {
      setState("idle");
      const status = err.response?.status;
      const data = err.response?.data;
      if (!err.response) setError("Cannot reach the server. Try again.");
      else if (status === 400)
        setError(data?.message || data?.error || "Please check your input.");
      else setError("Something went wrong. Try again later.");
    }
  };

  const reset = () => {
    setBikeId("");
    setReportType("");
    setCategory("");
    setDescription("");
    setError("");
    setState("idle");
  };

  if (state === "sent") {
    return (
      <main className="rep-page">
        <div className="rep-success" role="status">
          <p>{t("Report sent. Thank you, we will check the bike.")}</p>
          <div className="rep-actions">
            <button className="rep-btn" onClick={reset}>
              {t("Report another")}
            </button>
            <Link className="rep-btn" to="/stations">
              {t("Back to stations")}
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="rep-page">
      <h1>{t("Report a problem")}</h1>
      <form className="rep-card" onSubmit={onSubmit} noValidate>
        {loadError && (
          <div className="rep-error" role="alert">
            {t(loadError)}
          </div>
        )}
        {error && (
          <div className="rep-error" role="alert">
            {t(error)}
          </div>
        )}

        <label htmlFor="bike">{t("Bike")}</label>
        <select
          id="bike"
          value={bikeId}
          onChange={(e) => setBikeId(e.target.value)}
          required
        >
          <option value="">{t("Select bike")}</option>
          {bikes.map((b) => (
            <option key={b.id} value={b.id}>
              {b.label}
            </option>
          ))}
        </select>

        <label htmlFor="rtype">{t("Report type")}</label>
        <select
          id="rtype"
          value={reportType}
          onChange={(e) => setReportType(e.target.value)}
          required
        >
          <option value="">{t("Select type")}</option>
          {REPORT_TYPES.map((type) => (
            <option key={type.value} value={type.value}>
              {t(type.label)}
            </option>
          ))}
        </select>

        <label htmlFor="cat">{t("Category")}</label>
        <select
          id="cat"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          required
        >
          <option value="">{t("Select category")}</option>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {t(c.label)}
            </option>
          ))}
        </select>

        <label htmlFor="desc">{t("Describe the problem")}</label>
        <textarea
          id="desc"
          value={description}
          maxLength={MAX_LEN}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={t("For example: front brake does not work")}
          required
        />
        <div className="rep-hint">
          {trimmed.length < MIN_LEN
            ? t("At least {n} characters", { n: MIN_LEN })
            : `${description.length}/${MAX_LEN}`}
        </div>

        <button
          className="rep-btn block"
          type="submit"
          disabled={!valid || state === "sending"}
        >
          {t(state === "sending" ? "Sending..." : "Send report")}
        </button>
      </form>
    </main>
  );
}