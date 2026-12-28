import { sfx, isMuted, setMuted, unlockAudio } from "./audio.js";
import { clearBoard, onBoardChange, readBoard, submitScore } from "./leaderboard.js";
import {
  COUNTDOWN_MS,
  MATCH_MS,
  POSTS,
  WARDS,
  WAVES,
  createMatch,
  place,
  postByKey,
  selectWard,
  summarize,
  tick,
  wardByKey,
  waveAt,
} from "./logic.js";
import { createRenderer } from "./render.js";

const params = new URLSearchParams(location.search);
const boardOnly = params.get("board") === "1";
const forcedSeed = params.has("seed") ? Number(params.get("seed")) : null;
const skipTutorial = params.get("tutorial") === "0";
const TUTORIAL_CALL = {
  wardId: "flare",
  postId: "east",
  reason: "Practice call. No score yet.",
  issuedAt: 0,
  expiresAt: Number.POSITIVE_INFINITY,
  window: 1,
};

const els = {
  app: document.getElementById("app"),
  overlay: document.getElementById("overlay"),
  title: document.getElementById("title-sheet"),
  count: document.getElementById("count-sheet"),
  result: document.getElementById("result-sheet"),
  boardSheet: document.getElementById("board-sheet"),
  boardScreen: document.getElementById("board-screen"),
  play: document.getElementById("play-btn"),
  practice: document.getElementById("practice-btn"),
  tutorialSkip: document.getElementById("tutorial-skip"),
  tutorialPrompt: document.getElementById("tutorial-prompt"),
  again: document.getElementById("again-btn"),
  titleBtn: document.getElementById("title-btn"),
  boardBtn: document.getElementById("board-btn"),
  boardClose: document.getElementById("board-close"),
  mute: document.getElementById("mute-btn"),
  callsign: document.getElementById("callsign"),
  meters: document.getElementById("meters"),
  time: document.getElementById("time-left"),
  score: document.getElementById("score"),
  combo: document.getElementById("combo"),
  wave: document.getElementById("wave-name"),
  banner: document.getElementById("call-banner"),
  callMain: document.getElementById("call-main"),
  callReason: document.getElementById("call-reason"),
  timerFill: document.getElementById("call-timer-fill"),
  coach: document.getElementById("coach-line"),
  waveFlash: document.getElementById("wave-flash"),
  countNum: document.getElementById("count-num"),
  resultRank: document.getElementById("result-rank"),
  resultScore: document.getElementById("result-score"),
  resultPlace: document.getElementById("result-place"),
  resultHolds: document.getElementById("result-holds"),
  resultMisses: document.getElementById("result-misses"),
  resultStreak: document.getElementById("result-streak"),
  canvas: document.getElementById("yard"),
};

const renderer = createRenderer(els.canvas);
const state = {
  mode: "title",
  match: null,
  countdownEnds: 0,
  now: performance.now(),
  hoverPost: null,
  placed: null,
  lastWave: 1,
  lastCallId: 0,
  idleTimer: 0,
  lastFrame: performance.now(),
  tutorialStep: "ward",
  practiced: false,
};

function wardName(id) {
  return (WARDS.find((ward) => ward.id === id) || {}).name || id;
}

function postName(id) {
  return (POSTS.find((post) => post.id === id) || {}).name || id;
}

function showSheet(which) {
  els.overlay.hidden = which === "none";
  els.title.hidden = which !== "title";
  els.count.hidden = which !== "count";
  els.result.hidden = which !== "result";
  els.boardSheet.hidden = which !== "board";
}

function renderBoard(target, rows, highlight) {
  if (!rows.length) {
    target.innerHTML = `<p class="board-empty">No scores yet. Be the first caller.</p>`;
    return;
  }
  target.innerHTML = rows
    .map((row, index) => {
      const mine = highlight && row.at === highlight.at && row.name === highlight.name && row.score === highlight.score;
      return `<div class="board-row${mine ? " you" : ""}"><span>${index + 1}</span><span>${row.name}<br><small>${row.rank}${mine ? " · you" : ""}</small></span><strong>${row.score}</strong></div>`;
    })
    .join("");
}

let boardHighlight = null;

function refreshBoards(highlight) {
  if (arguments.length) boardHighlight = highlight || null;
  const rows = readBoard();
  renderBoard(document.getElementById("title-board"), rows.slice(0, 5));
  renderBoard(document.getElementById("result-board"), rows.slice(0, 5), boardHighlight);
  renderBoard(document.getElementById("full-board"), rows);
  renderBoard(document.getElementById("display-board"), rows);
}

function markCalledWard(wardId) {
  document.querySelectorAll(".ward").forEach((button) => {
    button.classList.toggle("called", button.dataset.ward === wardId);
  });
}

function flashWard(wardId) {
  const button = document.querySelector(`.ward[data-ward="${wardId}"]`);
  if (!button) return;
  button.classList.remove("hit");
  void button.offsetWidth;
  button.classList.add("hit");
}

function setWardButtons(wardId) {
  document.querySelectorAll(".ward").forEach((button) => {
    button.setAttribute("aria-pressed", button.dataset.ward === wardId ? "true" : "false");
  });
}

function flashWave(wave) {
  els.waveFlash.hidden = false;
  els.waveFlash.textContent = wave.name;
  window.clearTimeout(flashWave.timer);
  flashWave.timer = window.setTimeout(() => {
    els.waveFlash.hidden = true;
  }, 1100);
}

function beginCountdown() {
  unlockAudio();
  sfx.start();
  state.mode = "count";
  state.countdownEnds = performance.now() + COUNTDOWN_MS;
  els.meters.hidden = true;
  els.banner.hidden = true;
  els.tutorialSkip.hidden = true;
  els.tutorialPrompt.hidden = true;
  markCalledWard(null);
  showSheet("count");
}

function startTutorial() {
  unlockAudio();
  state.mode = "tutorial";
  state.tutorialStep = "ward";
  state.match = null;
  state.placed = null;
  els.meters.hidden = true;
  els.banner.hidden = false;
  els.tutorialSkip.hidden = false;
  els.tutorialPrompt.hidden = false;
  els.callMain.textContent = "FLARE · EAST RAIL";
  els.callReason.textContent = "Practice call. No score yet.";
  els.tutorialPrompt.textContent = "Tap Flare.";
  els.coach.textContent = "Practice first. Tap the ward I named.";
  els.timerFill.style.transform = "scaleX(1)";
  setWardButtons(null);
  markCalledWard("flare");
  showSheet("none");
  sfx.call();
}

function finishTutorial() {
  state.practiced = true;
  els.tutorialPrompt.textContent = "Clean hold. Starting the match.";
  els.coach.textContent = "That's the whole game.";
  window.setTimeout(() => {
    if (state.mode === "tutorial") beginCountdown();
  }, 1200);
}

function requestStart() {
  if (!skipTutorial && !state.practiced) startTutorial();
  else beginCountdown();
}

function startMatch(now) {
  const seed = Number.isFinite(forcedSeed) ? forcedSeed : (Math.random() * 1e9) >>> 0;
  const name = (els.callsign.value || "FAN").trim() || "FAN";
  state.match = createMatch({ seed, now, name });
  state.mode = "play";
  state.lastWave = 1;
  state.lastCallId = 0;
  state.placed = null;
  els.meters.hidden = false;
  els.banner.hidden = false;
  showSheet("none");
  setWardButtons(state.match.selectedWard);
  sfx.call();
}

function finishMatch() {
  const summary = summarize(state.match);
  const saved = submitScore(summary);
  const place = saved.board.findIndex((row) => row.at === saved.row.at && row.name === saved.row.name && row.score === saved.row.score) + 1;
  refreshBoards(saved.row);
  state.mode = "result";
  els.banner.hidden = true;
  els.tutorialSkip.hidden = true;
  els.resultRank.textContent = summary.rank;
  els.resultScore.textContent = String(summary.score);
  els.resultPlace.textContent = place > 0 ? `Board place #${place}` : "Board updated";
  els.resultHolds.textContent = String(summary.holds);
  els.resultMisses.textContent = String(summary.misses);
  els.resultStreak.textContent = String(summary.bestCombo);
  markCalledWard(null);
  showSheet("result");
  sfx.end();
  window.clearTimeout(state.idleTimer);
  state.idleTimer = window.setTimeout(() => {
    if (state.mode === "result") goTitle();
  }, 20000);
}

function goTitle() {
  state.mode = "title";
  state.match = null;
  els.meters.hidden = true;
  els.banner.hidden = true;
  showSheet("title");
  refreshBoards(null);
}

function tryPlace(postId) {
  if (state.mode === "tutorial") {
    if (state.tutorialStep !== "post") {
      els.tutorialPrompt.textContent = "Tap Flare first.";
      sfx.miss();
      return;
    }
    if (postId !== "east") {
      els.tutorialPrompt.textContent = "East Rail is the called post.";
      els.coach.textContent = "The call names the post.";
      sfx.miss();
      return;
    }
    state.placed = { postId: "east", wardId: "flare", until: performance.now() + 900 };
    state.tutorialStep = "done";
    sfx.hold("flare");
    flashWard("flare");
    finishTutorial();
    return;
  }
  if (state.mode !== "play" || !state.match) return;
  const before = state.match.call ? state.match.call.id : 0;
  const wardId = state.match.selectedWard;
  const feedback = place(state.match, postId, performance.now());
  if (!feedback) return;
  state.placed = {
    postId: feedback.placedPost,
    wardId,
    until: performance.now() + 1100,
  };
  if (feedback.outcome === "hold") {
    sfx.hold(wardId);
    flashWard(wardId);
  } else sfx.miss();
  if (state.match.call && state.match.call.id !== before) sfx.call();
  syncHud(performance.now());
}

function syncHud(now) {
  const match = state.match;
  if (!match) return;
  const left = Math.max(0, Math.ceil((match.endsAt - now) / 1000));
  els.time.textContent = String(left);
  els.score.textContent = String(match.score);
  els.combo.textContent = String(match.combo);
  const wave = waveAt(now - match.startedAt);
  els.wave.textContent = wave.name;
  els.coach.textContent = match.coachLine;
  if (match.call) {
    els.callMain.textContent = `${wardName(match.call.wardId).toUpperCase()} · ${postName(match.call.postId).toUpperCase()}`;
    els.callReason.textContent = match.call.reason;
    const remain = Math.max(0, match.call.expiresAt - now) / match.call.window;
    els.timerFill.style.transform = `scaleX(${remain})`;
    markCalledWard(match.call.wardId);
    if (match.call.id !== state.lastCallId) state.lastCallId = match.call.id;
  }
  if (wave.id !== state.lastWave) {
    state.lastWave = wave.id;
    flashWave(wave);
    sfx.wave();
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - state.lastFrame) / 1000);
  state.lastFrame = now;
  state.now = now;

  if (state.mode === "count") {
    const left = Math.ceil((state.countdownEnds - now) / 1000);
    els.countNum.textContent = String(Math.max(1, left));
    if (now >= state.countdownEnds) startMatch(now);
  }

  if (state.mode === "tutorial") {
    renderer.draw(
      {
        mode: "tutorial",
        now,
        call: { ...TUTORIAL_CALL, issuedAt: now - 400, expiresAt: now + 4000 },
        feedback: null,
        hoverPost: state.hoverPost,
        placed: state.placed,
        waveId: 1,
      },
      dt
    );
    requestAnimationFrame(frame);
    return;
  }

  if (state.mode === "play" && state.match) {
    const beforeMisses = state.match.misses;
    const beforeCall = state.match.call ? state.match.call.id : 0;
    tick(state.match, now);
    if (state.match.misses > beforeMisses) sfx.miss();
    if (state.match.call && state.match.call.id !== beforeCall) sfx.call();
    syncHud(now);
    if (state.match.over) finishMatch();
  }

  renderer.draw(
    {
      mode: state.mode,
      now,
      call: state.match ? state.match.call : null,
      feedback: state.match ? state.match.feedback : null,
      hoverPost: state.hoverPost,
      placed: state.placed,
      waveId: state.match ? state.match.waveId : 1,
    },
    dt
  );
  requestAnimationFrame(frame);
}

function bind() {
  els.play.addEventListener("click", requestStart);
  els.practice.addEventListener("click", startTutorial);
  els.tutorialSkip.addEventListener("click", () => {
    state.practiced = true;
    beginCountdown();
  });
  els.again.addEventListener("click", beginCountdown);
  els.titleBtn.addEventListener("click", goTitle);
  els.boardBtn.addEventListener("click", () => {
    refreshBoards();
    showSheet("board");
  });
  els.boardClose.addEventListener("click", () => {
    if (state.mode === "result") showSheet("result");
    else if (state.mode === "play") showSheet("none");
    else showSheet("title");
  });
  els.mute.addEventListener("click", () => {
    const next = setMuted(!isMuted());
    els.mute.textContent = next ? "Sound off" : "Sound on";
    els.mute.setAttribute("aria-pressed", next ? "true" : "false");
  });

  document.querySelectorAll(".ward").forEach((button) => {
    button.addEventListener("click", () => {
      unlockAudio();
      if (state.mode === "tutorial") {
        setWardButtons(button.dataset.ward);
        if (button.dataset.ward === "flare") {
          state.tutorialStep = "post";
          els.tutorialPrompt.textContent = "Now tap East Rail.";
          els.coach.textContent = "Good. Place it on the named post.";
          sfx.tap();
        } else {
          state.tutorialStep = "ward";
          els.tutorialPrompt.textContent = "The call says Flare.";
          sfx.miss();
        }
        return;
      }
      if (state.match) selectWard(state.match, button.dataset.ward);
      setWardButtons(button.dataset.ward);
      sfx.tap();
    });
  });

  els.canvas.addEventListener("pointerdown", (event) => {
    unlockAudio();
    const post = renderer.hitTest(event.clientX, event.clientY);
    if (post) tryPlace(post.id);
  });
  els.canvas.addEventListener("pointermove", (event) => {
    const post = renderer.hitTest(event.clientX, event.clientY);
    state.hoverPost = post ? post.id : null;
  });
  els.canvas.addEventListener("pointerleave", () => {
    state.hoverPost = null;
  });

  window.addEventListener("keydown", (event) => {
    if (event.repeat) return;
    const key = event.key;
    if (key === "m" || key === "M") {
      els.mute.click();
      return;
    }
    if (state.mode === "title" && (key === "Enter" || key === " ")) {
      event.preventDefault();
      requestStart();
      return;
    }
    if (state.mode === "result" && (key === "Enter" || key === " ")) {
      event.preventDefault();
      beginCountdown();
      return;
    }
    const ward = wardByKey(key);
    if (ward) {
      if (state.mode === "tutorial") {
        document.querySelector(`.ward[data-ward="${ward.id}"]`).click();
        return;
      }
      if (state.match) selectWard(state.match, ward.id);
      setWardButtons(ward.id);
      sfx.tap();
      return;
    }
    const post = postByKey(key);
    if (post) tryPlace(post.id);
  });

  window.addEventListener("resize", () => renderer.resize());
  onBoardChange(() => refreshBoards());
}

function bootBoardOnly() {
  els.app.hidden = true;
  els.overlay.hidden = true;
  els.boardScreen.hidden = false;
  refreshBoards();
  onBoardChange(() => refreshBoards());
}

window.BoothRally = {
  getState() {
    return {
      mode: state.mode,
      match: state.match
        ? {
            score: state.match.score,
            combo: state.match.combo,
            holds: state.match.holds,
            misses: state.match.misses,
            over: state.match.over,
            call: state.match.call,
            selectedWard: state.match.selectedWard,
            waveId: state.match.waveId,
          }
        : null,
    };
  },
  start() {
    requestStart();
  },
  skipPractice() {
    state.practiced = true;
    beginCountdown();
  },
  choose(wardId) {
    if (state.match) selectWard(state.match, wardId);
    setWardButtons(wardId);
  },
  place(postId) {
    tryPlace(postId);
  },
  clearBoard,
  MATCH_MS,
  WAVES,
};

if (boardOnly) bootBoardOnly();
else {
  bind();
  refreshBoards();
  showSheet("title");
  renderer.resize();
  requestAnimationFrame(frame);
}
