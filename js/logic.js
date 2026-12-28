/** Pure match rules for Booth Rally. Safe to import from the browser or Node tests. */

export const MATCH_MS = 60000;
export const COUNTDOWN_MS = 3000;

export const POSTS = [
  { id: "north", name: "North Arch", key: "Q", x: 0.5, y: 0.3 },
  { id: "roof", name: "Roof Walk", key: "W", x: 0.76, y: 0.32 },
  { id: "east", name: "East Rail", key: "E", x: 0.82, y: 0.52 },
  { id: "west", name: "West Stair", key: "A", x: 0.18, y: 0.52 },
  { id: "mid", name: "Mid Lantern", key: "S", x: 0.5, y: 0.54 },
  { id: "south", name: "South Dock", key: "D", x: 0.5, y: 0.76 },
];

export const WARDS = [
  { id: "bulwark", name: "Bulwark", key: "1", hint: "Hold a gate", tone: "#f0c36a" },
  { id: "flare", name: "Flare", key: "2", hint: "Light a flank", tone: "#3ddec8" },
  { id: "snare", name: "Snare", key: "3", hint: "Trap a lane", tone: "#ff8a6a" },
];

export const WAVES = [
  { id: 1, name: "Opening", until: 15000, window: 5000, line: "Read the call. Place the ward." },
  { id: 2, name: "Tempo", until: 30000, window: 3600, line: "Calls come faster. Keep the streak." },
  { id: 3, name: "Split", until: 45000, window: 2700, line: "Windows shrink. Trust the call." },
  { id: 4, name: "Final Rally", until: 60000, window: 2100, line: "Last push. Every hold counts." },
];

const REASONS = {
  bulwark: ["Gate stack incoming.", "Hold the choke.", "They are grouping up."],
  flare: ["Flankers need light.", "Dark side is moving.", "Light that approach."],
  snare: ["Rush lane is open.", "Catch them on the path.", "Slow the sprint."],
};

const COACH_OK = ["Clean hold.", "That's the read.", "Yard is steady.", "Good call."];
const COACH_MISS = ["Wrong post.", "Reset and listen.", "Missed the read.", "Next call."];

export function waveAt(elapsedMs) {
  const t = Math.max(0, elapsedMs);
  return WAVES.find((wave) => t < wave.until) || WAVES[WAVES.length - 1];
}

export function rankFor(score) {
  if (score >= 4500) return "Lantern Legend";
  if (score >= 3000) return "Booth Ace";
  if (score >= 1500) return "Steady Caller";
  return "Yard Rookie";
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function rand() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(rand, list) {
  return list[Math.floor(rand() * list.length)];
}

function issueCall(match, now) {
  const elapsed = now - match.startedAt;
  const wave = waveAt(elapsed);
  let ward = pick(match.rand, WARDS);
  let post = pick(match.rand, POSTS);
  if (match.lastPost && post.id === match.lastPost && match.rand() > 0.25) {
    post = pick(match.rand, POSTS.filter((item) => item.id !== match.lastPost));
  }
  if (match.lastWard && ward.id === match.lastWard && match.rand() > 0.45) {
    ward = pick(match.rand, WARDS.filter((item) => item.id !== match.lastWard));
  }
  match.lastPost = post.id;
  match.lastWard = ward.id;
  match.call = {
    id: match.callSeq++,
    wardId: ward.id,
    postId: post.id,
    reason: pick(match.rand, REASONS[ward.id]),
    issuedAt: now,
    expiresAt: now + wave.window,
    window: wave.window,
  };
  match.coachLine = `${ward.name} on ${post.name}.`;
  return match.call;
}

export function createMatch({ seed = 1, now = 0, name = "FAN" } = {}) {
  const match = {
    seed: seed >>> 0,
    rand: mulberry32(seed >>> 0),
    name: String(name || "FAN").slice(0, 12).toUpperCase(),
    startedAt: now,
    endsAt: now + MATCH_MS,
    score: 0,
    combo: 0,
    bestCombo: 0,
    holds: 0,
    misses: 0,
    callSeq: 1,
    call: null,
    selectedWard: "bulwark",
    lastPost: null,
    lastWard: null,
    waveId: 1,
    feedback: null,
    coachLine: "Listen for the first call.",
    over: false,
    events: [],
  };
  issueCall(match, now);
  match.waveId = waveAt(0).id;
  return match;
}

function pushEvent(match, event) {
  match.events.push(event);
  if (match.events.length > 24) match.events.shift();
}

function resolve(match, now, outcome, detail, placedPost) {
  const call = match.call;
  if (!call) return null;
  let gained = 0;
  if (outcome === "hold") {
    match.combo += 1;
    match.bestCombo = Math.max(match.bestCombo, match.combo);
    match.holds += 1;
    const remain = Math.max(0, call.expiresAt - now);
    const timeBonus = Math.round(80 * (remain / call.window));
    const perfect = remain / call.window >= 0.55;
    const mult = 1 + Math.min(match.combo - 1, 12) * 0.08;
    gained = Math.round((120 + timeBonus + (perfect ? 40 : 0)) * mult);
    match.score += gained;
    match.feedbackPerfect = perfect;
    match.reaction = perfect ? "Perfect hold." : pick(match.rand, COACH_OK);
  } else {
    match.combo = 0;
    match.misses += 1;
    match.reaction = detail || pick(match.rand, COACH_MISS);
  }
  match.feedback = {
    outcome,
    postId: call.postId,
    wardId: outcome === "hold" ? match.selectedWard : call.wardId,
    gained,
    perfect: outcome === "hold" ? Boolean(match.feedbackPerfect) : false,
    at: now,
    placedPost: placedPost || call.postId,
  };
  match.feedbackPerfect = false;
  pushEvent(match, { type: outcome, gained, postId: call.postId, at: now });
  match.call = null;
  if (now < match.endsAt) issueCall(match, now);
  match.coachLine = match.reaction;
  return match.feedback;
}

export function selectWard(match, wardId) {
  if (!WARDS.some((ward) => ward.id === wardId) || match.over) return match;
  match.selectedWard = wardId;
  return match;
}

export function place(match, postId, now) {
  if (match.over || !match.call) return null;
  if (!POSTS.some((post) => post.id === postId)) return null;
  const call = match.call;
  const wardOk = match.selectedWard === call.wardId;
  const postOk = postId === call.postId;
  if (wardOk && postOk) return resolve(match, now, "hold", null, postId);
  const why = !wardOk && !postOk ? "Wrong ward and post." : !wardOk ? "Wrong ward." : "Wrong post.";
  return resolve(match, now, "miss", why, postId);
}

export function tick(match, now) {
  if (match.over) return match;
  const elapsed = now - match.startedAt;
  const wave = waveAt(elapsed);
  if (wave.id !== match.waveId) {
    match.waveId = wave.id;
    pushEvent(match, { type: "wave", waveId: wave.id, at: now });
  }
  if (match.call && now >= match.call.expiresAt) {
    resolve(match, now, "miss", "Too slow.");
  }
  if (now >= match.endsAt) {
    match.over = true;
    match.call = null;
    match.coachLine = "Time. Step back and check the board.";
    pushEvent(match, { type: "end", at: now });
  }
  if (match.feedback && now - match.feedback.at > 1100) match.feedback = null;
  return match;
}

export function summarize(match) {
  return {
    name: match.name,
    score: match.score,
    holds: match.holds,
    misses: match.misses,
    bestCombo: match.bestCombo,
    rank: rankFor(match.score),
  };
}

export function postByKey(key) {
  const upper = String(key || "").toUpperCase();
  return POSTS.find((post) => post.key === upper) || null;
}

export function wardByKey(key) {
  return WARDS.find((ward) => ward.key === String(key)) || null;
}
