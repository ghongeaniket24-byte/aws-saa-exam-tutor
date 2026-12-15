// Stepped quiz levels + full exam simulation.
// Bank: ~170 ORIGINAL exam-style questions written for this app, modeled on the
// official SAA-C03 exam guide domains. No leaked/dumped exam questions — for
// AWS's own questions the app deep-links the official Skill Builder practice set.
// Levels: Easy 20 · Medium 50 · Hard 100 · Very Hard = 65-question, 130-minute
// exam simulation, domain-weighted like the real exam (Secure 30%, Resilient
// 26%, High-Performing 24%, Cost-Optimized 20%), pass mark 720/1000.
import { QUIZ } from "./content.js";
import { BANK_A } from "./quizbank-a.js";
import { BANK_B } from "./quizbank-b.js";
import { BANK_C } from "./quizbank-c.js";

// Difficulty + topic for the original 24 questions (ids q1..q24 stay stable so
// existing quiz history keeps meaning the same thing).
const EXISTING_META = [
  ["medium", "endpoints"], ["easy", "encryption"], ["easy", "monitoring"],
  ["medium", "edge"], ["easy", "iam"], ["medium", "edge"],
  ["easy", "rds"], ["medium", "dr"], ["easy", "messaging"],
  ["easy", "elb"], ["medium", "ec2"], ["medium", "elb"],
  ["easy", "elb"], ["medium", "containers"], ["medium", "dynamodb"],
  ["easy", "analytics"], ["medium", "analytics"], ["easy", "elb"],
  ["medium", "s3"], ["easy", "cost"], ["medium", "cost"],
  ["medium", "endpoints"], ["easy", "cost"], ["medium", "dynamodb"],
];

const existing = QUIZ.map((q, i) => ({
  ...q,
  difficulty: EXISTING_META[i][0],
  topic: EXISTING_META[i][1],
}));

const added = [...BANK_A, ...BANK_B, ...BANK_C].map(
  ([domain, difficulty, topic, q, options, answer, why], i) => ({
    id: `q${25 + i}`, domain, difficulty, topic, q, options, answer, why,
  })
);

export const QUESTION_BANK = [...existing, ...added];
export const QUESTION_BY_ID = Object.fromEntries(QUESTION_BANK.map((q) => [q.id, q]));

export const LEVELS = [
  { id: "easy", name: "Easy", icon: "🌱", count: 20,
    blurb: "Foundational, single-service questions. Start here to lock in the basics." },
  { id: "medium", name: "Medium", icon: "🔥", count: 50,
    blurb: "Realistic scenarios with two-service trade-offs — 'MOST secure / cost-effective' thinking." },
  { id: "hard", name: "Hard", icon: "💪", count: 100,
    blurb: "Multi-service architecture and exam traps. Take it in sets of 10 — progress saves automatically." },
  { id: "exam", name: "Very Hard — Exam Simulation", icon: "🎓", count: 65,
    blurb: "Exactly like the real thing: 65 questions, 130-minute timer, domain-weighted, no explanations until you submit. Pass mark 720/1000." },
];

export const EXAM_MINUTES = 130;
export const EXAM_PASS_MARK = 720;
// 65 questions split by official domain weights (30/26/24/20).
export const EXAM_DOMAIN_COUNTS = { secure: 19, resilient: 17, performing: 16, cost: 13 };

// Deterministic shuffle so a level's question order mixes domains but is the
// same for everyone (stable for resume/progress).
function seededShuffle(arr, seed) {
  const a = [...arr];
  let s = seed >>> 0 || 1;
  const rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function levelQuestions(levelId) {
  if (levelId === "exam") return examQuestions(Date.now());
  const seed = { easy: 101, medium: 202, hard: 303 }[levelId] || 404;
  return seededShuffle(QUESTION_BANK.filter((q) => q.difficulty === levelId), seed);
}

// Fresh domain-weighted 65-question set drawn from Medium + Hard each attempt.
export function examQuestions(seed) {
  const pool = QUESTION_BANK.filter((q) => q.difficulty !== "easy");
  const picked = [];
  for (const [domain, count] of Object.entries(EXAM_DOMAIN_COUNTS)) {
    const inDomain = seededShuffle(pool.filter((q) => q.domain === domain), seed + domain.length * 7919);
    picked.push(...inDomain.slice(0, count));
  }
  return seededShuffle(picked, seed ^ 0x9e3779b9);
}

// Rough scaled-score estimate (AWS reports 100–1000, pass 720). This is an
// estimate for guidance only — the real scaling is equated per exam form.
export function scaledEstimate(score, total) {
  if (!total) return 100;
  return Math.min(1000, Math.max(100, Math.round(100 + 900 * (score / total))));
}
