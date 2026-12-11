import { createOpenAICompatible } from "@ai-sdk/openai-compatible";

// Local development: set OLLAMA_MODEL (e.g. "qwen3:8b") in .env.local to use a local Ollama model
// instead of the Vercel AI Gateway. Never set it on Vercel.
const OLLAMA_MODEL = process.env.OLLAMA_MODEL;
const OLLAMA_URL = process.env.OLLAMA_BASE_URL ?? "http://localhost:11434/v1";

export const GATEWAY_MODEL = "anthropic/claude-haiku-5.5";
export const usingOllama = () => Boolean(OLLAMA_MODEL) && !process.env.VERCEL;

/** Model for streamText / generateText: an Ollama model object locally, or a gateway model string. */
export const getModel = () =>
  usingOllama()
    ? createOpenAICompatible({ name: "ollama", baseURL: OLLAMA_URL })(OLLAMA_MODEL as string)
    : GATEWAY_MODEL;

/** Disable qwen3's "thinking" so reasoning tokens don't eat the output budget and slow answers. */
export const modelProviderOptions = () =>
  usingOllama() ? { openaiCompatible: { reasoningEffort: "none" } } : undefined;

// On Vercel the AI Gateway authenticates with the deployment's OIDC token (supplied per request).
// Locally it needs AI_GATEWAY_API_KEY or a VERCEL_OIDC_TOKEN pulled with `vercel env pull`.
export const aiConfigured = () =>
  usingOllama() ||
  Boolean(process.env.VERCEL || process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN);

/** Human-readable name of the model in use, shown on the chat page. */
export const modelLabel = () => (usingOllama() ? `${OLLAMA_MODEL} (local Ollama)` : GATEWAY_MODEL.split("/").pop());
