const KEY_STORAGE = "openaiKey";

// An error whose message is written for the visitor
export class UserError extends Error {}

// Kept until the tab is closed
export const getOpenAiKey = () => sessionStorage.getItem(KEY_STORAGE) ?? "";
export const saveOpenAiKey = (key: string) =>
  sessionStorage.setItem(KEY_STORAGE, key);
export const removeOpenAiKey = () => sessionStorage.removeItem(KEY_STORAGE);

export function requireOpenAiKey(): string {
  const key = getOpenAiKey();
  if (!key) throw new UserError("Add your OpenAI key first, then try again.");
  return key;
}
