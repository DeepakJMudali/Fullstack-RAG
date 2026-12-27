import { useRef, useState, type SubmitEvent } from "react";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { addWebsite, clearIndexingResult } from "../store/indexingSlice";

// Accepts "example.com/page" as well as a full address
function toWebUrl(text: string) {
  const value = text.trim();
  const url = /^[a-z][a-z\d+.-]*:\/\//i.test(value) ? value : `https://${value}`;
  if (!URL.canParse(url)) return null;
  const { protocol, hostname, href } = new URL(url);
  return /^https?:$/.test(protocol) && hostname.includes(".") ? href : null;
}

function AddWebsite() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState("");
  const [isInvalid, setIsInvalid] = useState(false);
  const dispatch = useAppDispatch();
  const { url, status, error } = useAppSelector((state) => state.indexing);
  const isLoading = status === "loading";

  const open = () => {
    dispatch(clearIndexingResult());
    setIsInvalid(false);
    dialogRef.current?.showModal();
  };

  const handleSubmit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isLoading) return;

    const webUrl = toWebUrl(text);
    setIsInvalid(!webUrl);
    if (webUrl) dispatch(addWebsite(webUrl));
    else dispatch(clearIndexingResult());
  };

  return (
    <>
      <button type="button" className="button" onClick={open}>
        {isLoading ? "Adding website…" : "Add a website"}
      </button>

      <dialog
        ref={dialogRef}
        className="website-dialog"
        aria-labelledby="website-title"
      >
        <form onSubmit={handleSubmit} noValidate>
          <h2 id="website-title">Add a website</h2>
          <p id="website-hint" className="hint">
            Only the page at this address is added, not the rest of the site.
            Adding a page again updates it.
          </p>

          <label htmlFor="website-url">Page address</label>
          <input
            id="website-url"
            type="url"
            autoComplete="url"
            placeholder="https://example.com/page"
            value={text}
            onChange={(e) => setText(e.target.value)}
            aria-describedby="website-hint website-status"
            aria-invalid={isInvalid}
          />

          <div id="website-status" className="website-status" aria-live="polite">
            {isInvalid && (
              <p className="error">
                Enter a full page address, like https://example.com/page.
              </p>
            )}
            {isLoading && <p>Reading and saving {url}…</p>}
            {status === "succeeded" && (
              <p>Added {url}. You can ask about it now.</p>
            )}
            {status === "failed" && (
              <p className="error">
                Couldn’t add {url}. {error}
              </p>
            )}
          </div>

          <div className="dialog-actions">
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
              disabled={!text.trim() || isLoading}
            >
              {isLoading ? "Adding…" : "Add website"}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

export default AddWebsite;
