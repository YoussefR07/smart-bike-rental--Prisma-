import { createContext, useContext } from "react";

export const UiContext = createContext(null);

// { confirm(text) -> Promise<boolean>, toast(text) }
export const useUi = () => useContext(UiContext);
