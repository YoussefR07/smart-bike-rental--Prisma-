import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { UiContext } from "./ui";
import { useLang } from "./lang";

export default function UiProvider({ children }) {
  const { t } = useLang();
  const [question, setQuestion] = useState(null); // { text, resolve }
  const [message, setMessage] = useState("");
  const dialog = useRef(null);

  const confirm = useCallback(
    (text, action = "Delete") => new Promise((resolve) => setQuestion({ text, action, resolve })), []);
  const value = useMemo(() => ({ confirm, toast: setMessage }), [confirm]);

  useEffect(() => {
    if (question) dialog.current?.showModal();
  }, [question]);

  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(""), 4000);
    return () => clearTimeout(t);
  }, [message]);

  const answer = (yes) => {
    question.resolve(yes);
    setQuestion(null);
  };

  return (
    <UiContext.Provider value={value}>
      {children}
      {question && (
        <dialog ref={dialog} className="dialog" onCancel={() => answer(false)}>
          <p>{t(question.text)}</p>
          <div className="ride-actions">
            <button className="btn-ghost" onClick={() => answer(false)}>{t("Cancel")}</button>
            <button className="ride-btn end" onClick={() => answer(true)}>{t(question.action)}</button>
          </div>
        </dialog>
      )}
      <div className="toast-region" role="status">
        {message && <div className="toast">{t(message)}</div>}
      </div>
    </UiContext.Provider>
  );
}
