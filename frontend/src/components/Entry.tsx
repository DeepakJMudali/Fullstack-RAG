import { useEffect, useRef } from "react";
import Markdown from "react-markdown";
import {
  askQuestion,
  selectIsLoading,
  type ChatEntry,
} from "../store/chatSlice";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import Sources from "./Sources";

function Entry({ entry }: { entry: ChatEntry }) {
  const { id, question, answer, sources, status, error } = entry;
  const ref = useRef<HTMLElement>(null);
  const dispatch = useAppDispatch();
  const isLoading = useAppSelector(selectIsLoading);

  // Bring a new question to the top of the page
  useEffect(() => {
    ref.current?.scrollIntoView({ block: "start" });
  }, []);

  return (
    <article className="entry" ref={ref}>
      <h2 className="question">
        <mark>{question}</mark>
      </h2>

      <div className="answer" aria-live="polite">
        {status === "loading" && (
          <>
            <p className="searching">Searching your pages…</p>
            <p className="slow-note">
              The server may be waking up. This can take a minute.
            </p>
          </>
        )}
        {status === "failed" && (
          <div className="failure">
            <p>{error}</p>
            <button
              type="button"
              disabled={isLoading}
              onClick={() => dispatch(askQuestion({ id, question }))}
            >
              Try again
            </button>
          </div>
        )}
        {status === "succeeded" && <Markdown>{answer}</Markdown>}
      </div>

      {sources.length > 0 && <Sources sources={sources} />}
    </article>
  );
}

export default Entry;
