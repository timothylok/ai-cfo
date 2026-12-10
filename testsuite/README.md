# Test suite

Local server: `npm run dev` → http://localhost:3000

| Command | What it does | Needs server? |
|---|---|---|
| `npm test` | Unit tests: finance maths, alerts, scenarios, rule-based chat routing | No |
| `npm run test:api` | Page and API smoke tests, plus the chat guardrails | Yes |
| `npm run test:all` | Both | Yes |

Point the API tests at production with `BASE_URL=https://ai-cfo-steel.vercel.app npm run test:api`.

`manual-test-cases.md` is the click-through checklist for everything in the UI.

## AI mode vs rule-based mode
The chat and board pack use the AI model when it is available and fall back to rule-based answers otherwise.
Until a card is added to the Vercel account (free AI Gateway credit), only rule-based mode runs.
Manual cases marked **[AI]** apply only once AI works; the others apply in both modes.
