import { useRef, useState, type SubmitEvent } from "react";
import { getOpenAiKey, removeOpenAiKey, saveOpenAiKey } from "../api/openaiKey";

function OpenAiKey() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState("");
  const [hasKey, setHasKey] = useState(() => getOpenAiKey() !== "");
  const [isInvalid, setIsInvalid] = useState(false);

  const open = () => {
    setText("");
    setIsInvalid(false);
    dialogRef.current?.showModal();
  };

  const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const key = text.trim();
    // The key is sent in a header, which only allows these characters
    if (!/^[\x21-\x7e]{1,300}$/.test(key)) {
      setIsInvalid(true);
      return;
    }
    saveOpenAiKey(key);
    setHasKey(true);
    setText("");
    dialogRef.current?.close();
  };

  const handleRemove = () => {
    removeOpenAiKey();
    setHasKey(false);
    dialogRef.current?.close();
  };

  return (
    <>
      <button type="button" className="button" onClick={open}>
        {hasKey ? "Change OpenAI key" : "Add your OpenAI key"}
      </button>

      <dialog
        ref={dialogRef}
        className="website-dialog"
        aria-labelledby="key-title"
      >
        <form onSubmit={handleSubmit} noValidate>
          <h2 id="key-title">Your OpenAI key</h2>
          <p id="key-hint" className="hint">
            Questions and added pages are charged to your OpenAI account. The key
            stays in this tab until you close it. It is sent to our server with
            each request, but not saved there.
          </p>

          <label htmlFor="openai-key">API key</label>
          <input
            id="openai-key"
            type="password"
            autoComplete="off"
            placeholder="sk-…"
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-describedby="key-hint key-status"
            aria-invalid={isInvalid}
          />
          <div id="key-status" className="website-status" aria-live="polite">
            {isInvalid && (
              <p className="error">
                That doesn’t look like an API key. Copy it again from OpenAI.
              </p>
            )}
          </div>

          <div className="dialog-actions">
            {hasKey && (
              <button type="button" className="button" onClick={handleRemove}>
                Remove key
              </button>
            )}
            <button
              type="button"
              className="button"
              onClick={() => dialogRef.current?.close()}
            >
              Close
            </button>
            <button
              type="submit"
              className="button button-primary"
              disabled={!text.trim()}
            >
              Save key
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

export default OpenAiKey;
