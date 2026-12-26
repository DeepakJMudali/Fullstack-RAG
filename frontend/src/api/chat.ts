export interface Source {
  text: string;
  url: string | null;
}

export interface ChatAnswer {
  answer: string;
  sources: Source[];
}

interface ChatResponse {
  content: {
    question: string;
    answer: string;
    documents: {
      page_content: string;
      metadata: { source_url?: string };
    }[];
  };
}

export class RateLimitError extends Error {}

// "/api" is proxied to the FastAPI backend in vite.config.ts (vercel.json when live)
export async function fetchAnswer(question: string): Promise<ChatAnswer> {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ message: question }),
  });

  if (response.status === 429) {
    throw new RateLimitError("Too many questions. Please try again later.");
  }
  if (!response.ok) {
    throw new Error(`Chat request failed with status ${response.status}`);
  }

  const { content }: ChatResponse = await response.json();
  return {
    answer: content.answer,
    sources: content.documents.map((doc) => ({
      text: doc.page_content.replace(/\s+/g, " ").trim(),
      url: doc.metadata.source_url ?? null,
    })),
  };
}
