export const AI_MODEL = "anthropic/claude-haiku-5.5";

// On Vercel the AI Gateway authenticates with the deployment's OIDC token (supplied per request).
// Locally it needs AI_GATEWAY_API_KEY or a VERCEL_OIDC_TOKEN pulled with `vercel env pull`.
export const aiConfigured = () =>
  Boolean(process.env.VERCEL || process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN);
