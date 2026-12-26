const KEY_STORAGE = "indexingKey";

function sendUrl(url: string): Promise<Response> {
  const params = new URLSearchParams({ url });
  return fetch(`/api/indexing?${params}`, {
    method: "POST",
    headers: { "X-Indexing-Key": sessionStorage.getItem(KEY_STORAGE) ?? "" },
  });
}

// "/api" is proxied to the FastAPI backend in vite.config.ts (vercel.json when live)
export async function indexWebsite(url: string): Promise<void> {
  let response = await sendUrl(url);

  // The live backend needs a key. Ask once and keep it until the tab is closed.
  if (response.status === 401) {
    const key = window.prompt("Enter the indexing key to add a website");
    if (key) {
      sessionStorage.setItem(KEY_STORAGE, key.trim());
      response = await sendUrl(url);
    }
    if (response.status === 401) {
      sessionStorage.removeItem(KEY_STORAGE);
      throw new Error("A correct indexing key is needed to add a website.");
    }
  }
  if (response.ok) return;

  // The backend sends { error } when it can't load or save the page
  const body: { error?: string } | null = await response
    .json()
    .catch(() => null);
  throw new Error(
    body?.error ?? "Check that the backend is running, then try again.",
  );
}
