import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles/tokens.css";
import "./styles/app.css";
import App from "./App.jsx";
import UiProvider from "./context/UiProvider.jsx";
import LanguageProvider from "./context/LanguageProvider.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <LanguageProvider>
      <UiProvider>
        <App />
      </UiProvider>
    </LanguageProvider>
  </StrictMode>
);