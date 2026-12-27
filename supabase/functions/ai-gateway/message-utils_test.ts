import { normalizeChatMessages } from "./message-utils.ts";

Deno.test("keeps a simple new user prompt even when old history has empty or malformed rows", () => {
  const result = normalizeChatMessages([
    {role:"assistant",content:""},
    null,
    {role:"system",content:"ignore"},
    {role:"user",content:"hola"}
  ]);
  if (result.error || result.messages.length !== 1 || result.messages[0].content !== "hola") {
    throw new Error("A simple prompt should survive malformed legacy history.");
  }
});

Deno.test("drops oversized old history instead of rejecting the new prompt", () => {
  const result = normalizeChatMessages([
    {role:"user",content:"x".repeat(15000)},
    {role:"assistant",content:"y".repeat(15000)},
    {role:"user",content:"hola"}
  ]);
  if (result.error || result.messages.length !== 1 || result.messages[0].content !== "hola") {
    throw new Error("Oversized old history should be pruned.");
  }
});

Deno.test("preserves the newest prompt while pruning context beyond 40,000 characters", () => {
  const history = Array.from({length:8},(_,index)=>({role:index%2===0?"user":"assistant",content:String(index).repeat(11000)}));
  history.push({role:"user",content:"hola"});
  const result = normalizeChatMessages(history);
  const total = result.messages.reduce((sum,item)=>sum+item.content.length,0);
  if (result.error || total > 40000 || result.messages.at(-1)?.content !== "hola") {
    throw new Error("Context must stay within budget and retain the newest prompt.");
  }
});

Deno.test("folds consecutive messages with the same role to keep provider turns valid", () => {
  const result = normalizeChatMessages([
    {role:"user",content:"mensaje anterior"},
    {role:"user",content:"hola"}
  ]);
  if (result.error || result.messages.length !== 1 || result.messages[0].content !== "mensaje anterior\n\nhola") {
    throw new Error("Consecutive user turns should be merged in chronological order.");
  }
});

Deno.test("rejects an oversized current prompt with a specific issue", () => {
  const result = normalizeChatMessages([{role:"user",content:"x".repeat(12001)}]);
  if (result.error !== "latest_too_long") throw new Error("An oversized current prompt needs a specific validation result.");
});

Deno.test("does not call an assistant-only history a new user request", () => {
  const result = normalizeChatMessages([{role:"assistant",content:"respuesta anterior"}]);
  if (result.error !== "latest_not_user") throw new Error("A request must end with a user turn.");
});
