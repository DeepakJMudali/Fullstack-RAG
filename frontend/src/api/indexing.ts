import { requireOpenAiKey } from "./openaiKey";

const KEY_STORAGE = "indexingKey";

function sendUrl(url: string, key: string): Promise<Response> {
  const params = new URLSearchParams({ url });
  return fetch(`/api/indexing?${params}`, {
    method: "POST",
    headers: { "X-Indexing-Key": key, "X-OpenAI-Key": requireOpenAiKey() },
  });
}

// "/api" is proxied to the FastAPI backend in vite.config.ts (vercel.json when live)
export async function indexWebsite(url: string): Promise<void> {
  let response = await sendUrl(
    url,
    sessionStorage.getItem(KEY_STORAGE) ?? "",
  );

  // The live backend needs a key. Ask once and keep it until the tab is closed.
  if (response.status === 401) {
    const key = window
      .prompt("Enter the indexing key to add a website")
      ?.trim();
    // fetch throws on characters that aren't allowed in a header
    if (key && /^[\x21-\x7e]+$/.test(key)) {
      response = await sendUrl(url, key);
    }
    if (response.status === 401) {
      sessionStorage.removeItem(KEY_STORAGE);
      throw new Error("A correct indexing key is needed to add a website.");
    }
    if (key) sessionStorage.setItem(KEY_STORAGE, key);
  }
  if (response.ok) return;

  // The backend sends { error } when it can't load or save the page,
  // and { detail } when there is a problem with the OpenAI key
  const body: { error?: string; detail?: string } | null = await response
    .json()
    .catch(() => null);
  throw new Error(
    body?.error ||
      body?.detail ||
      "Check that the backend is running, then try again.",
  );
}
