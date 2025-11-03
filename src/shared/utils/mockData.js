/**
 * Pick a random element from an array
 */
function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Shuffle an array randomly
 */
function shuffled(arr) {
  return [...arr].sort(() => Math.random() - 0.5);
}

/**
 * Generate mock metrics for a ski video
 */
export function generateMockMetrics() {
  const speeds = [46, 53, 61, 68, 72, 79, 84, 91];

  const positives = [
    "Good balance through turns",
    "Forward pressure on skis",
    "Stable upper body",
    "Smooth edge transitions",
    "Centered stance",
    "Consistent rhythm",
    "Strong pole plants",
    "Dynamic weight distribution",
    "Excellent hip alignment",
    "Quick reflexes and adjustments",
    "Fluid carving technique",
    "Good knee flexion",
    "Strong core engagement",
    "Effective pressure control",
    "Clean line selection",
    "Confident speed management",
    "Proper hip angulation",
    "Good ankle flex",
    "Strong outside ski commitment",
    "Smooth upper-lower body separation",
  ];

  const improvements = [
    "Earlier edge engagement",
    "Increase angulation",
    "Hands a bit wider",
    "Finish turns stronger",
    "Look further downhill",
    "More pressure on the outside ski",
    "Reduce backseat position",
    "Increase hip drive into turn",
    "Maintain quieter upper body",
    "Commit more to fall line",
    "Release edges more completely",
    "Extend more through turn completion",
    "Stay taller in transition",
    "Drive more with downhill ski",
    "Keep hands in peripheral vision",
    "Build more pressure earlier",
    "Reduce excessive rotation",
    "Improve pole timing",
    "Square shoulders to fall line",
    "Engage edges more progressively",
  ];

  return {
    speedKmh: pick(speeds),
    overall: 60 + Math.floor(Math.random() * 40),
    technical: 50 + Math.floor(Math.random() * 50),
    positives: shuffled(positives).slice(0, 2),
    improvements: shuffled(improvements).slice(0, 2),
  };
}