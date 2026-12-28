import test from "node:test";
import assert from "node:assert/strict";
import {
  MATCH_MS,
  createMatch,
  place,
  rankFor,
  selectWard,
  tick,
  waveAt,
} from "../js/logic.js";

test("a correct ward and post scores, builds combo, and issues the next call", () => {
  const match = createMatch({ seed: 7, now: 0, name: "ama" });
  assert.equal(match.name, "AMA");
  const call = match.call;
  selectWard(match, call.wardId);
  const feedback = place(match, call.postId, 400);
  assert.equal(feedback.outcome, "hold");
  assert.equal(feedback.perfect, true);
  assert.equal(match.coachLine, "Perfect hold.");
  assert.ok(match.score > 0);
  assert.equal(match.combo, 1);
  assert.equal(match.holds, 1);
  assert.notEqual(match.call.id, call.id);
});

test("a wrong post misses, clears the streak, and keeps the match going", () => {
  const match = createMatch({ seed: 11, now: 0 });
  const call = match.call;
  selectWard(match, call.wardId);
  match.combo = 4;
  const wrong = call.postId === "north" ? "south" : "north";
  const feedback = place(match, wrong, 300);
  assert.equal(feedback.outcome, "miss");
  assert.equal(match.combo, 0);
  assert.equal(match.misses, 1);
  assert.equal(match.coachLine, "Wrong post.");
  assert.equal(match.score, 0);
  assert.ok(match.call);
});

test("an unanswered call times out as a miss", () => {
  const match = createMatch({ seed: 3, now: 0 });
  const expires = match.call.expiresAt;
  tick(match, expires + 1);
  assert.equal(match.misses, 1);
  assert.equal(match.holds, 0);
});

test("waves tighten the response window and the match ends at 60 seconds", () => {
  assert.equal(waveAt(0).window > waveAt(20000).window, true);
  assert.equal(waveAt(20000).window > waveAt(50000).window, true);
  const match = createMatch({ seed: 5, now: 1000 });
  tick(match, 1000 + MATCH_MS);
  assert.equal(match.over, true);
  assert.equal(match.call, null);
});

test("a late correct hold still scores, without the perfect bonus", () => {
  const match = createMatch({ seed: 9, now: 0 });
  const call = match.call;
  selectWard(match, call.wardId);
  const late = call.expiresAt - Math.floor(call.window * 0.2);
  const feedback = place(match, call.postId, late);
  assert.equal(feedback.outcome, "hold");
  assert.equal(feedback.perfect, false);
  assert.ok(match.score > 0);
});

test("ranks rise with score", () => {
  assert.equal(rankFor(200), "Yard Rookie");
  assert.equal(rankFor(1800), "Steady Caller");
  assert.equal(rankFor(3200), "Booth Ace");
  assert.equal(rankFor(5000), "Lantern Legend");
});
