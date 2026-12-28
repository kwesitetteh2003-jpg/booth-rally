# Booth Rally — submission notes

## Category

Category 3: Event Mini Game.

Cloud9 x JetBrains: Sky's The Limit Hackathon 2026 asks for a mini game a fan can play at a booth: quick to learn, short to finish, and reliable across repeated sessions.

## One-line pitch

Booth Rally is a 60-second booth game. Coach Sera calls a defense, the fan places the matching ward on an original arena map, and a local leaderboard turns each short run into a score to beat.

## Who it is for

A fan waiting at an event booth, including someone who has never played a tactics game. The whole loop is readable in a few seconds: read the call, choose the ward, tap the post.

## Features

- A complete loop: title, short practice, countdown, 60-second match, rank, and local leaderboard.
- Coach callouts that name both the ward and the post, with a shrinking response window.
- Four escalating waves: Opening, Tempo, Split, and Final Rally.
- Immediate feedback: ward-colored hold bursts, a perfect bonus for a fast answer, distinct ward sounds, streak, coach reaction, and a miss flash.
- A result screen with rank, board place, holds, misses, best streak, the local leaderboard, and Replay.
- Mouse, touch, and keyboard controls.
- Large UI for a booth screen, with a layout that keeps the map and ward buttons visible on a phone.
- Offline local leaderboard, plus a second-screen view at `?board=1`.
- Replay from the result screen, and an automatic return to the title if that screen is left idle.
- Original map, names, canvas art, and synthesized audio. No third-party trademarks or outside game assets are used in the game.

## Methodology

The booth problem is time and clarity. A fan should understand the job before the first rush reaches a post, finish inside a minute, and leave a score on the board.

Booth Rally turns that into one repeated decision. Each call is a ward plus a post. The correct answer is visible in the banner, so the skill is reading under a clock, not memorizing a manual. Later waves shorten the window, which raises pressure without adding new rules.

The map, Lantern Yard, uses six named posts and three wards: Bulwark holds a gate, Flare lights a flank, and Snare traps a lane. Those names are original. The game borrows the feeling of listening to a coach and executing a setup, without recreating another game's maps, agents, or presentation.

Scoring rewards a correct hold and a fast answer, then multiplies a streak. A wrong ward, wrong post, or timeout clears the streak and immediately serves the next call, so a miss never stalls the booth.

The leaderboard stays in the browser. A second monitor can show `?board=1` with no network connection after the page is loaded.

## How to run

```bash
python3 -m http.server 8080
```

Open `http://127.0.0.1:8080`.

## JetBrains tool

WebStorm 2026.3.2 (build WS-263.9005.87) was installed on Linux from the official JetBrains tarball and used to open this project.

After the project was trusted, WebStorm opened README.md, js/logic.js, and SUBMISSION.md, and this JetBrains section was checked in the WebStorm editor.

Rider was not used. This project is a browser game, so WebStorm is the matching IDE. Rider remains the category's recommended tool for game projects built on its supported stacks.

`.idea` project files are included as supporting evidence.

## Suggested Devpost fields

**Text description.** Booth Rally is a 60-second booth game. A fan reads Coach Sera's callout, places Bulwark, Flare, or Snare on the named post in Lantern Yard, and tries to hold a streak as the waves speed up. The match ends on a rank and a local leaderboard. Controls work with touch, mouse, and keyboard. The project was opened and edited in WebStorm 2026.3.2.

**Methodology.** See the Methodology section above.

**Demo video.** Upload the demo to YouTube and link it on the submission form.

**Repository.** The hackathon rules require a public GitHub, GitLab, or Bitbucket repository at submission time.

## Rules notes followed while building

- Category 3 session length is about one minute, under the suggested three-minute booth session.
- The game has a start, a playable match, and a score screen.
- Names, art, and audio are original.
- An MIT license is included.
- This repository does not register or submit the project on Devpost.
