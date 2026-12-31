import { useEffect, useState } from "react";
import { useLang } from "../context/lang";
import Icon from "./Icon";

// index.html sets data-theme before the first paint
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", theme === "dark" ? "#1c1b19" : "#B8812A");
}

export default function Toggles({ className = "" }) {
  const { lang, t, toggleLang } = useLang();
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || "light");

  useEffect(() => applyTheme(theme), [theme]);

  const toggleTheme = () => {
    const next = theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("theme", next); } catch { /* not saved */ }
    setTheme(next);
  };

  return (
    <div className={`toggles ${className}`}>
      <button type="button" className="toggle" onClick={toggleLang} lang={lang === "ar" ? "en" : "ar"}>
        {lang === "ar" ? "EN" : "عربي"}
      </button>
      <button type="button" className="toggle" onClick={toggleTheme}
        aria-label={t(theme === "dark" ? "Light mode" : "Dark mode")}
        title={t(theme === "dark" ? "Light mode" : "Dark mode")}>
        <Icon name={theme === "dark" ? "sun" : "moon"} />
      </button>
    </div>
  );
}
