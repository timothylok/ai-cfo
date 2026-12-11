# Manual test cases

Start the app (`npm run dev`) and open http://localhost:3000. Mark each case Pass/Fail.
Demo company: **Kea Construction Ltd**, figures as at 30 Nov 2026, NZD.

## 1. Navigation and layout
| ID | Steps | Expected | Result |
|---|---|---|---|
| NAV-1 | Click each sidebar item: Dashboard, Ask your CFO, Forecast & scenarios, Board pack | Each page loads; the active item is highlighted | ✅ Pass (2026-12-11) |
| NAV-2 | Check the sidebar footer | Shows the company, "Xero: demo data" and "Read-only access · nothing stored" | ✅ Pass (2026-12-11) |
| NAV-3 | Narrow the browser below 768px (or use device mode) | Sidebar is replaced by a slim top bar (logo, "Demo data") and a bottom tab bar (Home, Ask CFO, Forecast, Board) with the current page highlighted. No horizontal scrolling on any page; content is not hidden behind the tab bar | ✅ Pass (2026-12-11) |

## 2. Dashboard (`/`)
| ID | Steps | Expected | Result |
|---|---|---|---|
| DASH-1 | Look at the six KPI cards | Revenue Nov 26 **$701k** (▲14%) · Gross margin **31.6%** (▼5.1 pts) · Net profit TTM **$333k** · Cash **$252k** (1.3 months) · Receivables **$838k** ($375k overdue) · Debtor days **45** | ✅ Pass (2026-12-11) |
| DASH-2 | Read the amber "Your CFO's take" banner | Mentions sales up 14%, margin down 5.1 pts, $231k stuck with Coastline Property Group | ✅ Pass (2026-12-11) |
| DASH-3 | Revenue chart | 24 months; gross margin line is flat around 38% then falls sharply from Sep 26; hover shows a tooltip | ✅ Pass (2026-12-11) |
| DASH-4 | Cash chart | 12 months actual (green) joined to a dashed 6-month forecast; red "Safety buffer" line; low point in Mar 27 | ✅ Pass (2026-12-11) |
| DASH-5 | Health alerts list | 5 alerts, high first: Gross margin down 5.1 pts · Coastline $231k overdue · Cash headroom tight · Harbourview = 35% of revenue · 3 overhead lines up >10% | ✅ Pass (2026-12-11) |
| DASH-6 | "Who owes you money" table | Coastline $231,200 overdue (red); aging strip at the bottom with Current / 1-30 / 31-60 / 61-90 / 90+ summing to $838k | ✅ Pass (2026-12-11) |
| DASH-7 | Click "Can I afford a new hire? →" in the banner | Goes to Ask your CFO and answers the question automatically | ✅ Pass (2026-12-11) |
| DASH-8 | Click "Model scenarios →" on the cash chart | Goes to Forecast & scenarios | ✅ Pass (2026-12-11) |

## 3. Forecast & scenarios (`/forecast`)
Base case: lowest cash **$207k in Mar 27**, ending cash **$242k**, 6-month net profit **$82k**, safety buffer about **$197k**.

| ID | Steps | Expected (lowest cash · ending cash · status) | Result |
|---|---|---|---|
| FC-1 | Open the page, no changes | Base case above; status "Cash stays healthy"; table has 6 rows Dec 26 to May 27 | ✅ Pass (2026-12-11) |
| FC-2 | Click preset **Hire a project manager** | $163k (Mar 27) · $176k · "Breaches safety buffer" (amber); New hires slider = 1 | ✅ Pass (2026-12-11) |
| FC-3 | Click **Hire + collect Coastline** | $272k · $362k · "Cash stays healthy"; the Coastline checkbox is ticked | ✅ Pass (2026-12-11) |
| FC-4 | Click **Sales +20%** | $279k · $410k · healthy | ✅ Pass (2026-12-11) |
| FC-5 | Click **Cost inflation 8%** | $44k (May 27) · $44k · "Breaches safety buffer" | ✅ Pass (2026-12-11) |
| FC-6 | Click **Buy a $150k excavator** | $57k (Mar 27) · $92k · "Breaches safety buffer" | ✅ Pass (2026-12-11) |
| FC-7 | Click **Lose Harbourview (−35%)** | -$53k (May 27) · -$53k · "Cash goes negative" (red) | ✅ Pass (2026-12-11) |
| FC-8 | Click **Reset** | Back to the base case | ✅ Pass (2026-12-11) |
| FC-9 | Drag each slider by hand: sales, inflation, hires, equipment | KPI tiles, chart and table update instantly; the "Your scenario" purple line moves against the dashed base line | ✅ Pass (2026-12-11) |
| FC-10 | Set hires ≥ 1 | A "Salary per hire" slider appears. Set equipment > 0 and a "Purchase month" slider appears | ✅ Pass (2026-12-11) |
| FC-11 | Tick the Coastline checkbox only | Cash jumps by about $186k from Jan 27; label says "30+ day overdue" | ✅ Pass (2026-12-11) |

## 4. Ask your CFO (`/chat`)
Badge top right: **AI mode** (green) until the first failure, then **Rule-based mode (AI offline)** (amber). Until the card is added you will see rule-based mode after the first question.

| ID | Steps | Expected | Result |
|---|---|---|---| ✅ Pass (2026-12-11) |
| CHAT-1 | Open the page | Six suggestion chips, empty conversation | ✅ Pass (2026-12-11) |
| CHAT-2 | Click "Can I afford a new project manager on $120k?" | Bold verdict "Yes, but only if you collect Coastline's…"; $11,000/month; 3-row table (base $207k, +hire $163k, +hire & collected $272k); buffer $205k; recommendation: February start | ✅ Pass (2026-12-11) |
| CHAT-3 | "Why did profit decline this month?" | Says margin fell (32.9% last 3 months vs 38.0%); direct costs 61.8% → 67.1% of revenue; recommendation to reprice | ✅ Pass (2026-12-11) |
| CHAT-4 | "Forecast cashflow for the next six months." | Table Dec 26 to May 27; closing cash $283k, $304k, $270k, $207k, $221k, $242k | ✅ Pass (2026-12-11) |
| CHAT-5 | "Which customers are hurting our cash flow?" | Receivables $838k, $375k overdue; Coastline $231,200 overdue; Harbourview 35% concentration | ✅ Pass (2026-12-11) |
| CHAT-6 | "What happens if sales drop 20% and costs rise 5%?" | "Scenario: Sales -20%, Costs +5%"; lowest -$29k (May 27); "Cash goes negative" | ✅ Pass (2026-12-11) |
| CHAT-7 | "What should I worry about most right now?" | Month summary plus the top 3 issues | ✅ Pass (2026-12-11) |
| CHAT-8 | Type "Can I afford to buy a new excavator in March?" | $150,000 purchase in Mar 27; lowest $57k; "only if you collect… or finance it" | ✅ Pass (2026-12-11) |
| CHAT-9 | Type "Can I afford a $90k hire?" | Uses $90,000 (not 120k) in the answer | ✅ Pass (2026-12-11) |
| CHAT-10 | Ask something unrelated, e.g. "hello" | Falls back to the month summary with example questions | ✅ Pass (2026-12-11) |
| CHAT-11 | Click "New chat" | Conversation clears (the mode badge stays as it was) | ✅ Pass (2026-12-11) |
| CHAT-12 | Paste 600+ characters | Input stops at 600 characters | ✅ Pass (2026-12-11) |
| CHAT-13 | Send a second question after the first | Both answers stay on screen; page scrolls to the newest | |
| CHAT-14 [AI] | With AI working, ask any chip | Small grey "✓ Read KPIs / Modelled hire affordability" chips above the answer; answer under about 200 words; all figures match the dashboard | |
| CHAT-15 [AI] | Ask "What is the weather in Auckland?" | Politely stays on finance; invents no figures | |

## 5. Board pack (`/board-pack`)
| ID | Steps | Expected | Result |
|---|---|---|---|
| BP-1 | Open the page | Headline strip: Revenue TTM $6.84M · Net profit TTM $333k · Cash $252k · Debtor days 45 | |
| BP-2 | Section 2 table | Last 3 months (Sep 26, Oct 26, Nov 26); gross margin 34.5% → 32.8% → 31.6% | |
| BP-3 | Section 3 risk register | Same alerts as the dashboard, in compact form | |
| BP-4 | Click **✦ Generate commentary** | Button shows "Writing board commentary…", then sections: Executive summary, Performance commentary, Key risks, Recommendations for the board | |
| BP-5 | Read the footer line of the commentary | "Generated from template (AI offline)" in rule-based mode, or "Written by AI CFO" in AI mode | |
| BP-6 | Check the hiring recommendation | Says the $120k hire is affordable once the Coastline arrears are collected, with a February start | |
| BP-7 | Click ↻ Regenerate | Commentary reloads without errors | |
| BP-8 | Click **Print / save PDF** | Print preview hides the sidebar and buttons; cards don't split across pages | |
| BP-9 [AI] | After AI works, generate commentary | All numbers in the text match the dashboard; no invented figures; under about 450 words | |

## 6. Data consistency (the "numbers you can trust" check)
| ID | Check | Expected | Result |
|---|---|---|---|
| DATA-1 | Compare cash across dashboard, forecast starting point and chat | $252k everywhere | |
| DATA-2 | Compare the base forecast low point on Dashboard, Forecast page and chat | $207k in Mar 27 everywhere | |
| DATA-3 | Coastline: $231k (all overdue) vs $186k (30+ days) | Both appear; the $186k one is always labelled "30+ day" | |
| DATA-4 | Reload any page | Identical numbers every time (the data is deterministic) | |

## 7. Resilience and guardrails
| ID | Steps | Expected | Result |
|---|---|---|---|
| RES-1 | Stop the server mid-chat, ask a question | Chat shows no answer without crashing the page; no white screen | |
| RES-2 | Open the browser console on every page | No red errors | |
| RES-3 | `npm run test:api` | Guardrail tests pass (600-char limit, 20-message limit, 8,000-char history limit) | |
