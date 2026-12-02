# ♠ Poker Chip Circle

A frontend-only chip tracker for **home Texas Hold'em** games. Play with a real deck; the app handles chips:
blinds, every bet, side pots, players joining/leaving, and a **who-pays-whom** settlement at the end.

No backend, no login. Game state is saved in the browser (`localStorage`).

## Features
- 🎰 Neon "gaming" table: seats around an oval felt, dealer/SB/BB badges, live bets, pot, street indicator
- 🃏 Full No-Limit Hold'em betting: fold / check / call / bet / raise (min-raise enforced, ½-pot/pot presets) / all-in
- 🧮 Automatic main + side pots, split pots (odd chip left of button), heads-up blind rules, all-in run-outs
- ➕ Join mid-game (dealt in next hand), rebuy/top-up between hands (table stakes), seat reordering
- 🚪 Exit: cash out between hands, "leave after this hand", or "fold & leave now", then settle **now** or **at the end**
- 💸 Settlement: net per player, fewest-payments who-pays-whom, "mark paid", share/copy to group chat, chip-integrity check
- ↩️ Undo (last 40 actions) · 📜 Rules page · ❓ How-to-play guide · 📱 Mobile-first with bottom nav

## Run locally
```bash
npm install
npm run dev        # http://localhost:5173
npm test           # engine + settlement tests
npm run build      # static site in dist/
```

## Host it (static, free)
`npm run build` outputs a plain static site in `dist/` (relative paths, so it works from any folder).
- **Netlify**: drag-and-drop `dist/` at app.netlify.com/drop, or build cmd `npm run build`, publish dir `dist`
- **Vercel**: import the repo, framework "Vite" (defaults work)
- **GitHub Pages**: publish `dist/` (e.g. `gh-pages` branch or the official Pages action)
- **Cloudflare Pages**: build `npm run build`, output `dist`

## Code map
| File | What it does |
|---|---|
| `src/lib/engine.ts` | Pure game logic: hands, betting, pots, join/exit/rebuy |
| `src/lib/settlement.ts` | Net results, exit settlement, minimal transfers, share text |
| `src/lib/engine.test.ts` | Vitest tests for the above |
| `src/App.tsx` | State, persistence, undo, navigation |
| `src/components/*` | Table, Players, Settle, Rules, Guide, Modals |
| `src/styles.css` | All styling (CSS variables at the top for theming) |

## Money model
- **Net** = chips at the end (stack or cashed-out amount) − money put in (buy-in + rebuys)
- **Still owed** = net + payments made − payments received
- Nets always sum to zero; transfers are computed greedily (biggest debtor → biggest creditor).
