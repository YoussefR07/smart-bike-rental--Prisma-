import { useCallback, useEffect, useMemo, useState } from "react";
import { LangContext } from "./lang";
import { translate } from "../i18n/translate";

function initialLang() {
  try {
    const saved = localStorage.getItem("lang");
    if (saved === "ar" || saved === "en") return saved;
  } catch { /* storage can be blocked */ }
  return navigator.language?.startsWith("ar") ? "ar" : "en";
}

export default function LanguageProvider({ children }) {
  const [lang, setLang] = useState(initialLang);
  const dir = lang === "ar" ? "rtl" : "ltr";

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
    try { localStorage.setItem("lang", lang); } catch { /* not saved */ }
  }, [lang, dir]);

  const t = useCallback((text, vars) => translate(lang, text, vars), [lang]);
  const toggleLang = useCallback(() => setLang((l) => (l === "ar" ? "en" : "ar")), []);
  const value = useMemo(
    // "latn" keeps the digits the same in both languages
    () => ({ lang, dir, t, toggleLang, locale: lang === "ar" ? "ar-EG-u-nu-latn" : "en-GB" }),
    [lang, dir, t, toggleLang]
  );

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}
