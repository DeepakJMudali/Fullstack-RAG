import { requireOpenAiKey, UserError } from "./openaiKey";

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

// Must match max_length on Message in backend/src/backend/app.py
export const MAX_QUESTION_LENGTH = 2000;

// "/api" is proxied to the FastAPI backend in vite.config.ts (vercel.json when live)
export async function fetchAnswer(question: string): Promise<ChatAnswer> {
  const response = await fetch("/api/chat", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-OpenAI-Key": requireOpenAiKey(),
    },
    body: JSON.stringify({ message: question }),
  });

  if (response.status === 429) {
    throw new UserError("Too many questions. Please try again later.");
  }
  // The visitor's OpenAI key was rejected, or their account is out of credit
  if (response.status === 402 || response.status === 403) {
    const { detail }: { detail: string } = await response.json();
    throw new UserError(detail);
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
