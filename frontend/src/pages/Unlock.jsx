import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Html5Qrcode } from "html5-qrcode";
import api from "../api/client";

export default function Unlock() {
  const { bikeId } = useParams();
  const navigate = useNavigate();

  const [scanning, setScanning] = useState(false);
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
        setError("Invalid QR code. Please scan the code on this bike.");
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
    <div style={{ padding: 16, maxWidth: 420, margin: "0 auto" }}>
      <h2>Unlock bike #{bikeId}</h2>

      {error && <p role="alert" style={{ color: "var(--color-red)" }}>{error}</p>}
      {loading && <p>Unlocking...</p>}

      {scanning ? (
        <>
          <div id="qr-reader" />
          <button onClick={() => setScanning(false)}>Cancel scan</button>
        </>
      ) : (
        <button disabled={loading} onClick={() => { setError(""); setScanning(true); }}>
          Scan bike QR code
        </button>
      )}

      <hr />
      <h3>Or enter the code</h3>
      <input
        value={manualCode}
        onChange={(e) => setManualCode(e.target.value)}
        placeholder="Bike code"
      />
      <button disabled={loading} onClick={() => submit(manualCode)}>
        Unlock
      </button>
    </div>
  );
}