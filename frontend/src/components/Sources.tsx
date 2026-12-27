import type { Source } from "../api/chat";

function parseWebUrl(url: string | null) {
  if (!url || !URL.canParse(url)) return null;
  const parsed = new URL(url);
  return /^https?:$/.test(parsed.protocol) ? parsed : null;
}

function Sources({ sources }: { sources: Source[] }) {
  // Several excerpts often come from the same page, so list each page once
  const pages = new Map<string | null, Source[]>();
  for (const source of sources) {
    pages.set(source.url, [...(pages.get(source.url) ?? []), source]);
  }

  return (
    <aside className="sources" aria-label="Sources">
      <h3>Passages searched</h3>
      {[...pages].map(([url, excerpts]) => {
        const link = parseWebUrl(url);
        return (
          <div className="source" key={url}>
            {link ? (
              <a href={link.href} target="_blank" rel="noreferrer">
                {link.host.replace(/^www\./, "")}
                {link.pathname.replace(/\/$/, "")}
              </a>
            ) : (
              <span>{url ?? "Unknown page"}</span>
            )}
            {excerpts.map((excerpt, i) => (
              <details key={i}>
                <summary>
                  <span>{excerpt.text}</span>
                </summary>
              </details>
            ))}
          </div>
        );
      })}
    </aside>
  );
}

export default Sources;
