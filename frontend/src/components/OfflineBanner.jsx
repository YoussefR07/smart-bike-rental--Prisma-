import { useEffect, useState } from "react";
import { useLang } from "../context/lang";

export default function OfflineBanner() {
  const { t } = useLang();
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="offline" role="status">
      {t("You are currently offline. Some features may not work.")}
    </div>
  );
}