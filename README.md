# Booth Rally

**Live Demo:** https://booth-rally-pastorrufus5858-5739s-projects.vercel.app/  
**Second-Monitor Booth Leaderboard:** https://booth-rally-pastorrufus5858-5739s-projects.vercel.app/?board=1  
**Demo Video:** [Watch the demo](https://youtu.be/6CcUEQXQtsQ)  
**Hackathon:** [Cloud9 x JetBrains: Sky's The Limit Hackathon 2026](https://cloud9.devpost.com/) — Category 3: Event Mini Game


A 60-second browser game for an event booth. Coach Sera calls a defense. You pick the ward and place it on the named post before the rush arrives. Waves get faster, the score updates immediately, and a local leaderboard keeps the line moving.

The yard, coach, wards, art, and audio are original. The game does not use third-party trademarks or outside game assets.

## Play

No install is required beyond a static file server.

```bash
python3 -m http.server 8080
```

Open [http://127.0.0.1:8080](http://127.0.0.1:8080).

For a second booth monitor, open [http://127.0.0.1:8080/?board=1](http://127.0.0.1:8080/?board=1). The board reads the same browser storage and updates when a match ends. It works offline after the page has loaded.

## How a match works

1. Enter a callsign and press Play. The first run opens a short practice: tap Flare, then tap East Rail. Skip practice if you already know the game.
2. Read the call, for example `FLARE · EAST RAIL`.
3. Choose Bulwark, Flare, or Snare.
4. Place it on the named post.
5. After 60 seconds, the rank, board place, and local leaderboard appear. Replay starts the next match.

| Wave | Time | Response window |
| --- | --- | --- |
| Opening | 0–15s | 5.0s |
| Tempo | 15–30s | 3.6s |
| Split | 30–45s | 2.7s |
| Final Rally | 45–60s | 2.1s |

A correct hold scores 120 plus a timing bonus, then a streak multiplier. Answering in the first part of the window adds a perfect bonus. A wrong ward, wrong post, or late answer breaks the streak. Add `?tutorial=0` to skip practice.

## Controls

- Mouse or touch: tap a ward, then tap a post.
- Keyboard: `1` `2` `3` choose a ward. `Q` `W` `E` `A` `S` `D` place it on North Arch, Roof Walk, East Rail, West Stair, Mid Lantern, and South Dock.
- `M` mutes the original synthesized sound.
- Enter or Space starts the next match from the title or result screen.

## Tests

```bash
node --test tests/logic.test.mjs
```

## Project layout

- `index.html`, `css/game.css`, `js/` — the game
- `fonts/` — Bebas Neue and Outfit, SIL Open Font License
- `tests/logic.test.mjs` — match rules
- `SUBMISSION.md` — hackathon write-up notes

## JetBrains tool

This project was opened and checked in JetBrains WebStorm 2026.3.2. The WebStorm project files are included in `.idea`.

## Created by

**Rufus Worlanyo Gagakuma** — web developer and IT student at Ghana Communication Technology University (GCTU) in Accra, Ghana, and founder of [Trade Jotter](https://tradejotter.app), a trading journal for MetaTrader 5. Rufus designed and built Booth Rally as a solo entrant, focusing on practical tools for real people in Ghana and beyond.

## License

MIT. See `LICENSE`. Font licenses are in `fonts/`.

## JetBrains WebStorm Workflow

This project was opened, edited, and verified in **JetBrains WebStorm 2026.3.2** (build `WS-263.9005.87`). The `.idea/` project configuration is committed at the repository root as supporting evidence. Run unit tests directly in WebStorm or via:

```bash
npm test
```
