import test from 'node:test';
import assert from 'node:assert/strict';
import { updateTrack, motionGesture, matchTracks } from '../dist/tracking.js';

const pt = (x, y, visibility = 1) => ({ x, y, visibility });

function pose(cx = 0.5, { raised = false, lean = 0, kneeLiftL = 0, kneeLiftR = 0, hipY = 0.56, torsoSize = 0.23, kneeVis = 1 } = {}) {
  const l = Array.from({ length: 33 }, () => pt(cx, 0.4));
  l[0] = pt(cx + lean, 0.23);
  l[11] = pt(cx - 0.08 + lean, 0.33);
  l[12] = pt(cx + 0.08 + lean, 0.33);
  l[15] = pt(cx - 0.1 + lean, raised ? 0.2 : 0.57);
  l[16] = pt(cx + 0.1 + lean, 0.57);
  l[23] = pt(cx - 0.04, hipY);
  l[24] = pt(cx + 0.04, hipY);
  l[25] = pt(cx - 0.04, hipY + 0.17 - kneeLiftL, kneeVis);
  l[26] = pt(cx + 0.04, hipY + 0.17 - kneeLiftR, kneeVis);
  l[27] = pt(cx - 0.04, hipY + 0.34 - kneeLiftL, kneeVis);
  l[28] = pt(cx + 0.04, hipY + 0.34 - kneeLiftR, kneeVis);
  return { x: 1 - cx, y: (0.33 + hipY) / 2, size: torsoSize, aspect: 1.33, appearance: [1, 0, 0], appearanceQuality: 1, l };
}

test('original: held raised hand causes one jump, not repeated jumps', () => {
  const s = { registered: false };
  updateTrack(s, pose(), 1000);
  for (let t = 1100; t <= 1600; t += 100) motionGesture(s, pose(), t, true);
  assert.equal(motionGesture(s, pose(0.5, { raised: true }), 1700, true).jump, false);
  assert.equal(motionGesture(s, pose(0.5, { raised: true }), 1800, true).jump, true);
  assert.equal(motionGesture(s, pose(0.5, { raised: true }), 1900, true).jump, false);
});

test('original: couch lean drives direction after stable observations', () => {
  const s = { registered: false };
  updateTrack(s, pose(), 1000);
  motionGesture(s, pose(), 1300, false);
  motionGesture(s, pose(0.5, { lean: 0.12 }), 1400, false);
  assert.equal(motionGesture(s, pose(0.5, { lean: 0.12 }), 1500, false).direction, -1);
});

test('original: distinct clothing identities survive a side swap', () => {
  const a = { registered: false }, b = { registered: false };
  const left = pose(0.25);
  const right = pose(0.75);
  right.appearance = [0, 1, 0];
  updateTrack(a, left, 1000);
  updateTrack(b, right, 1000);
  assert.deepEqual(matchTracks([a, b], [{ ...right, x: 0.75 }, { ...left, x: 0.25 }], 1700).pairs, [1, 0]);
});

test('standing still never advances forward', () => {
  const s = { registered: false };
  updateTrack(s, pose(), 1000);
  for (let t = 1100; t <= 2000; t += 100) {
    const g = motionGesture(s, pose(), t, true);
    assert.equal(g.walkStrength, 0);
    assert.equal(g.direction, 0);
  }
});

test('gentle low-amplitude alternating march advances smoothly', () => {
  const s = { registered: false };
  updateTrack(s, pose(), 1000);
  motionGesture(s, pose(), 1100, true);
  motionGesture(s, pose(), 1200, true);
  // Small kid knee lift (~0.018 raw -> ~0.078 normalized, below old 0.105 threshold!)
  const g1 = motionGesture(s, pose(0.5, { kneeLiftL: 0.018 }), 1300, true);
  const g2 = motionGesture(s, pose(0.5, { kneeLiftR: 0.018 }), 1500, true);
  assert.ok(g1.walkStrength > 0.5, `expected walkStrength > 0.5, got ${g1.walkStrength}`);
  assert.equal(g2.direction, 1);
});

test('4 distinct players preserve identities across scramble', () => {
  const colors = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [0, 0, 0, 1]];
  const slots = colors.map((appearance, idx) => {
    const s = { registered: false, slotIndex: idx };
    const p = pose(0.15 + idx * 0.22);
    p.appearance = appearance;
    updateTrack(s, p, 1000);
    return s;
  });
  // Scrambled order in next frame
  const scrambled = [3, 1, 0, 2].map((origIdx, posIdx) => {
    const p = pose(0.15 + posIdx * 0.22);
    p.appearance = colors[origIdx];
    return p;
  });
  assert.deepEqual(matchTracks(slots, scrambled, 1600).pairs, [2, 1, 3, 0]);
});
