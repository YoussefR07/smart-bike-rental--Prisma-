import { createContext, useContext } from "react";

export const LangContext = createContext(null);

// { lang, locale, dir, t(english, vars), toggleLang() }
export const useLang = () => useContext(LangContext);
