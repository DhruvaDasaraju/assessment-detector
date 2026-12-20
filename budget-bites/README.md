# Budget Bites: student food-budget planner (prototype)

Prototype for **Swiggy Food for Thought 2.0**. Students set a monthly food budget; the app suggests Swiggy meals that fit it, warns before overspending, rewards staying on track, and lets parents top up a food wallet.

Open `index.html` in a browser. No build step, no server. State is kept in `localStorage`; use **Reset** in the sidebar to start over. Responsive: sidebar layout on desktop, bottom tabs on phones. Animations use GSAP (vendored in `js/vendor/`, standard no-charge licence) and switch off when the device asks for reduced motion. Light and dark themes: use the ☾ / ☀ button in the sidebar or on the login screen; the choice is remembered.

## What the demo shows

| Screen | What it does |
| --- | --- |
| Login | Choose Student or Parent, enter a mobile number and a one-time code (simulated: any 10-digit number, code `1234`). "Demo student" / "Demo parent" buttons skip straight in. Log out from the sidebar to switch accounts. |
| Onboarding | Set monthly budget, meals ordered per day, veg-only. Shows the per-day / per-week / per-meal split. |
| Home | Money left today, month progress against pace, projected month-end spend, low-wallet alert, coins and streak. |
| Meals | Swiggy listings filtered to the per-meal cap (or rest-of-day). Search, meal-slot chips, and **Plan my day**: the best-rated combination of dishes that fits what's left today. **Ask the meal AI**: type what you feel like ("high-protein dinner under ₹200") and get up to 4 picks that fit your budget. |
| Restaurants | All 154 restaurants in the snapshot with their Swiggy photo, rating, delivery time and distance. Filter by cuisine or pure veg; open one to see and add its dishes. |
| Checkout | Pays from the food wallet. If an order breaks today's cap, shows how it shrinks the daily cap for the rest of the month and suggests a cheaper swap. The daily limit set with the parent is a hard stop. |
| Order tracking | Simulated live status via the MCP client. |
| Tracker | Cumulative spend vs budget pace with projection, last 10 days vs daily cap, spend by meal type, recent activity. |
| Rewards | Bite Coins for every day under cap, 7-day streak bonus, redeem for free delivery / ₹40 off, badges. |
| About the idea | The problem, survey stats and how it works, for presenting. |
| Wallet & settings | Balance, top-up requests, the limits agreed with parents, and **what parents can see** (totals only / + meal types / every order). |
| Parent dashboard | Log in as a parent. Approve requests, top up via simulated UPI, set the daily limit and weekly auto top-up. Item-level detail is hidden unless the student shares it. |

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

`js/swiggy-data.js` holds a snapshot of **real Swiggy listings** fetched through the official Swiggy MCP server (`https://mcp.swiggy.com/food`, read-only tools `search_restaurants`, `search_menu` and `get_restaurant_menu`) on 20 Dec 2026, for a student hostel in east Bengaluru: 154 open restaurants within 8 km and 504 dishes, with Swiggy's own prices, ratings, distances and delivery times. `js/swiggy-mcp.js` is the client the app calls.

- **Photos**: restaurant and dish photos are the image URLs Swiggy returned, loaded from Swiggy's image server (`media-assets.swiggy.com`), not copied into this repo. 423 of the 504 dishes have their own photo from `get_restaurant_menu`. The rest show the restaurant's photo, and where outside images are blocked, cards show an emoji.
- **Not every restaurant**: Swiggy MCP has no "list everything" call, so the snapshot covers restaurants found through about 20 cuisine and name searches. Dish lists exist for 66 of them; the rest show their details only.

- Swiggy shows delivery fees only at checkout, so the app uses a labelled estimate from distance (₹20 up to 1.5 km, ₹30 up to 3 km, ₹40 beyond).
- Ordering, payment and tracking are **simulated**: no cart is created and nothing is ordered on Swiggy.
- In production, the same functions call Swiggy MCP from a backend after the student signs in to Swiggy (OAuth): `search_menu`, `search_restaurants`, `update_food_cart`, `place_food_order`, `track_food_order`.
- Prices change. Refresh the snapshot with the same MCP calls before a demo.

### Running as a claude.ai artifact

When the page runs as a claude.ai artifact it can use two optional extras, each with the viewer's consent:

- **Ask the meal AI** uses Claude: it gets the request, today's budget and up to 90 candidate dishes that fit, and may only pick from those. Elsewhere (for example GitHub Pages) the same box uses rule-based picks from the words in the request, and says so.
- **Live Swiggy search** appears when the viewer has the Swiggy MCP connector. It reads their saved addresses and searches Swiggy with `search_menu`, read-only. Nothing is added to their Swiggy cart and ordering stays simulated.

The demo budget is ₹9,000 a month to match real prices near the hostel; the sample order history uses the same real dishes.
