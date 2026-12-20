# Budget Bites: student food-budget planner (prototype)

Prototype for **Swiggy Food for Thought 2.0**. Students set a monthly food budget; the app suggests Swiggy meals that fit it, warns before overspending, rewards staying on track, and lets parents top up a food wallet.

Open `index.html` in a browser. No build step, no server. State is kept in `localStorage`; use **Reset** in the sidebar to start over. Responsive: sidebar layout on desktop, bottom tabs on phones. Light and dark themes: use the ☾ / ☀ button in the sidebar or on the login screen; the choice is remembered.

## What the demo shows

| Screen | What it does |
| --- | --- |
| Login | Choose Student or Parent, enter a mobile number and a one-time code (simulated: any 10-digit number, code `1234`). "Demo student" / "Demo parent" buttons skip straight in. Log out from the sidebar to switch accounts. |
| Onboarding | Set monthly budget, meals ordered per day, veg-only. Shows the per-day / per-week / per-meal split. |
| Home | Money left today, month progress against pace, projected month-end spend, low-wallet alert, coins and streak. |
| Meals | Swiggy listings filtered to the per-meal cap (or rest-of-day). Search, meal-slot chips, and **Plan my day**: the best-rated combination of dishes that fits what's left today. |
| Checkout | Pays from the food wallet. If an order breaks today's cap, shows how it shrinks the daily cap for the rest of the month and suggests a cheaper swap. Parent limits (daily limit, late-night pause) are hard stops. |
| Order tracking | Simulated live status via the MCP client. |
| Tracker | Cumulative spend vs budget pace with projection, last 10 days vs daily cap, spend by meal type, recent activity. |
| Rewards | Bite Coins for every day under cap, 7-day streak bonus, redeem for free delivery / ₹40 off, badges. |
| About the idea | The problem, survey stats and how it works, for presenting. |
| Wallet & settings | Balance, top-up requests, the limits agreed with parents, and **what parents can see** (totals only / + meal types / every order). |
| Parent dashboard | Log in as a parent. Approve requests, top up via simulated UPI, set daily limit, late-night pause and weekly auto top-up. Item-level detail is hidden unless the student shares it. |

**End day →** in the sidebar demo controls closes the simulated day so you can show coins, streaks and the daily cap adjusting.

## How the budget works

- **Daily cap** = (monthly budget − spent before today) ÷ days left, so overspending one day lowers the cap for the following days and saving raises it.
- **Per-meal cap** = what's left today ÷ planned meals not yet ordered.
- **Projection** = average daily spend so far × days in month.

## Survey insights behind the design (51 students)

- 86% run out of food money before month end at least sometimes; 47% often or almost every month.
- 76% rated a budget meal-planner 4–5 out of 5.
- 90% are open to a parent-funded wallet, but 69% said "depends on the limits".
- Free-text answers: students don't want parents seeing *what* or *when* they order. Hence privacy defaults to totals only.

## Swiggy MCP

`js/swiggy-mcp.js` is a mock client exposing `search_restaurants`, `search_menu`, `get_item`, `place_order` and `track_order` over sample listings. To connect to a real Swiggy MCP server, replace those function bodies with MCP tool calls; the rest of the app uses only that interface. Restaurants, dishes, prices and payments in this prototype are sample data.
