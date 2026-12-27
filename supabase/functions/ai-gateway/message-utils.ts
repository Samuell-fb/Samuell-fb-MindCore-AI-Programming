export type ChatRole = "user" | "assistant";
export type ChatMessage = { role: ChatRole; content: string };
export type MessageNormalizationResult = {
  messages: ChatMessage[];
  error?: "empty" | "latest_not_user" | "latest_too_long";
};

export const MAX_CHAT_MESSAGES = 20;
export const MAX_CHAT_MESSAGE_CHARS = 12000;
export const MAX_CHAT_TOTAL_CHARS = 40000;
const MAX_SCAN_MESSAGES = 80;

function textFromContent(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (Array.isArray(value)) {
    return value.map((part) => {
      if (typeof part === "string") return part;
      if (part && typeof part === "object" && typeof (part as {text?:unknown}).text === "string") {
        return (part as {text:string}).text;
      }
      return "";
    }).filter(Boolean).join("\n").trim();
  }
  if (value && typeof value === "object" && typeof (value as {text?:unknown}).text === "string") {
    return (value as {text:string}).text.trim();
  }
  return "";
}

function asMessage(value: unknown): ChatMessage | null {
  if (!value || typeof value !== "object") return null;
  const row = value as {role?:unknown;content?:unknown};
  if (row.role !== "user" && row.role !== "assistant") return null;
  const content = textFromContent(row.content);
  return content ? {role:row.role,content} : null;
}

/**
 * Normalizes persisted conversation context. Recent messages win over stale or
 * malformed history, so one oversized/empty legacy row cannot block a new prompt.
 * Consecutive messages from the same role are folded together for provider APIs
 * that expect alternating user/model turns.
 */
export function normalizeChatMessages(value: unknown): MessageNormalizationResult {
  if (!Array.isArray(value) || value.length === 0) return {messages:[],error:"empty"};
  const source = value.slice(-MAX_SCAN_MESSAGES);
  const newest = [...source].reverse().map(asMessage).find((item):item is ChatMessage => Boolean(item));
  if (!newest) return {messages:[],error:"empty"};
  if (newest.role !== "user") return {messages:[],error:"latest_not_user"};
  if (newest.content.length > MAX_CHAT_MESSAGE_CHARS) return {messages:[],error:"latest_too_long"};

  const selectedNewestFirst: ChatMessage[] = [];
  let totalChars = 0;
  for (let index = source.length - 1; index >= 0; index -= 1) {
    const item = asMessage(source[index]);
    if (!item || item.content.length > MAX_CHAT_MESSAGE_CHARS) continue;

    const previous = selectedNewestFirst[selectedNewestFirst.length - 1];
    if (previous && previous.role === item.role) {
      const merged = item.content + "\n\n" + previous.content;
      if (merged.length <= MAX_CHAT_MESSAGE_CHARS && totalChars + item.content.length <= MAX_CHAT_TOTAL_CHARS) {
        previous.content = merged;
        totalChars += item.content.length;
      }
      continue;
    }

    if (selectedNewestFirst.length >= MAX_CHAT_MESSAGES) break;
    if (totalChars + item.content.length > MAX_CHAT_TOTAL_CHARS) continue;
    selectedNewestFirst.push(item);
    totalChars += item.content.length;
  }

  const messages = selectedNewestFirst.reverse();
  if (!messages.length || messages[messages.length - 1].role !== "user") {
    return {messages:[],error:"latest_not_user"};
  }
  return {messages};
}
