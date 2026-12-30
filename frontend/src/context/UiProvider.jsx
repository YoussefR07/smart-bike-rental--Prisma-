import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { UiContext } from "./ui";

export default function UiProvider({ children }) {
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
          <p>{question.text}</p>
          <div className="ride-actions">
            <button className="btn-ghost" onClick={() => answer(false)}>Cancel</button>
            <button className="ride-btn end" onClick={() => answer(true)}>{question.action}</button>
          </div>
        </dialog>
      )}
      <div className="toast-region" role="status">
        {message && <div className="toast">{message}</div>}
      </div>
    </UiContext.Provider>
  );
}
