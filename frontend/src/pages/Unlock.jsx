import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Html5Qrcode } from "html5-qrcode";
import api from "../api/client";
import { useLang } from "../context/lang";

export default function Unlock() {
  const { t } = useLang();
  const { bikeId } = useParams();
  const navigate = useNavigate();

  const [scanning, setScanning] = useState(false);
  const [code, setCode] = useState("");

  // show the code printed on the bike, not the database id
  useEffect(() => {
    api.get("/bikes")
      .then((res) => setCode(res.data.find((b) => String(b.bike_id) === bikeId)?.bike_code ?? ""))
      .catch(() => {});
  }, [bikeId]);
  const [manualCode, setManualCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // send the code to the backend
  async function submit(qrPayload) {
    if (!qrPayload.trim()) {
      setError("Please scan or enter the bike code.");
      return;
    }
    if (!navigator.onLine) {
      setError("You are offline. Unlocking a bike needs internet.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await api.post(`/bikes/${bikeId}/unlock`, {
        qr_payload: qrPayload.trim(),
      });
      navigate("/ride", { state: { ride: res.data.data, bikeId } });
    } catch (err) {
      if (!err.response) {
        setError("Cannot reach the server. Check your internet and try again.");
      } else if (err.response.status === 400) {
        setError("That code doesn't match this bike. Scan or type the code on the bike.");
      } else if (err.response.status === 409) {
        setError(err.response.data?.error || "This bike is taken or you already have an active ride.");
      } else if (err.response.status === 404) {
        setError("Bike not found.");
      } else {
        setError("Something went wrong. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  }

  // camera scanner (runs only while scanning is true)
  useEffect(() => {
    if (!scanning) return;
    const scanner = new Html5Qrcode("qr-reader");
    scanner
      .start(
        { facingMode: "environment" },
        { fps: 10, qrbox: 250 },
        (text) => {
          setScanning(false);
          submit(text);
        },
        () => {}
      )
      .catch(() => {
        setScanning(false);
        setError("Camera not available. Enter the code manually.");
      });

    return () => {
      if (scanner.isScanning) {
        scanner.stop().then(() => scanner.clear()).catch(() => {});
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanning]);

  return (
    <main className="ride-page">
      <div className="page-head">
        <h1>{t("Unlock bike {code}", { code })}</h1>
        <p>{t("Scan the QR code on the bike, or type its code.")}</p>
      </div>

      <div className="ride-card">

      {error && <p role="alert" className="ride-error">{t(error)}</p>}
      {loading && <p>{t("Unlocking...")}</p>}

      {scanning ? (
        <>
          <div id="qr-reader" />
          <button className="btn-ghost block" onClick={() => setScanning(false)}>{t("Cancel scan")}</button>
        </>
      ) : (
        <button className="ride-btn block" disabled={loading} onClick={() => { setError(""); setScanning(true); }}>
          {t("Scan bike QR code")}
        </button>
      )}

      <div className="or">{t("or enter the code")}</div>
      <form className="code-row" onSubmit={(e) => { e.preventDefault(); submit(manualCode); }}>
      <input
        aria-label={t("Bike code")}
        value={manualCode}
        onChange={(e) => setManualCode(e.target.value)}
        placeholder={t("Bike code")}
      />
      <button className="ride-btn" type="submit" disabled={loading}>
        {t("Unlock")}
      </button>
      </form>
      </div>
    </main>
  );
}