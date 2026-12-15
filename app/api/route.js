import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { withDb, emptyDb, saveDb } from "../../lib/db.js";
import { FLASHCARDS, QUIZ, SEED_PLAN, PLAN_TOPICS } from "../../lib/content.js";
import { QUESTION_BANK, QUESTION_BY_ID, scaledEstimate } from "../../lib/quizbank.js";
import { topicForTask } from "../../lib/resources.js";
import { GLOSSARY, GLOSSARY_BY_TERM, hasExpansion, isTypeable } from "../../lib/glossary.js";
import { SCENARIO_BY_ID, GUIDED_BY_ID, scenarioTotal } from "../../lib/labs.js";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SESSION_DAYS = 30;
const uid = () => crypto.randomUUID();
const sha = (s) => crypto.createHash("sha256").update(s).digest("hex");
const now = () => new Date().toISOString();

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}
function verifyPassword(password, user) {
  const candidate = Buffer.from(hashPassword(password, user.salt), "hex");
  const stored = Buffer.from(user.passwordHash, "hex");
  return candidate.length === stored.length && crypto.timingSafeEqual(candidate, stored);
}

function publicUser(u) {
  return { id: u.id, saaId: u.saaId, name: u.name, email: u.email, isAdmin: u.isAdmin, createdAt: u.createdAt };
}
function logEvent(db, userId, type, detail = "") {
  db.events.push({ id: uid(), userId, type, detail, createdAt: now() });
}
function sessionUser(db, req) {
  const cookie = req.headers.get("cookie") || "";
  const match = cookie.match(/(?:^|;\s*)saa_session=([^;]+)/);
  if (!match) return null;
  const tokenHash = sha(decodeURIComponent(match[1]));
  const session = db.sessions.find((s) => s.tokenHash === tokenHash && new Date(s.expiresAt) > new Date());
  if (!session) return null;
  return db.users.find((u) => u.id === session.userId) || null;
}
function startSession(db, user) {
  const token = crypto.randomBytes(32).toString("hex");
  db.sessions = db.sessions.filter((s) => new Date(s.expiresAt) > new Date());
  db.sessions.push({ tokenHash: sha(token), userId: user.id, expiresAt: new Date(Date.now() + SESSION_DAYS * 864e5).toISOString() });
  return token;
}
function withCookie(res, token, req) {
  res.cookies.set("saa_session", token, {
    httpOnly: true, sameSite: "lax", path: "/", maxAge: SESSION_DAYS * 86400,
    secure: req?.headers.get("x-forwarded-proto") === "https",
  });
  return res;
}
const err = (message, status = 400) => {
  const res = NextResponse.json({ ok: false, error: message }, { status });
  res.__save = false; // read by withDb; never serialized into the body
  return res;
};
const noSave = (data) => { const res = NextResponse.json(data); res.__save = false; return res; };
// Client-local date (YYYY-MM-DD), accepted only within a day of server UTC
// so timezones work but dates can't be forged to farm streaks.
function clientDate(body) {
  const d = String(body?.date || body?.today || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return null;
  const diff = Math.abs(new Date(d + "T12:00:00Z") - new Date(now().slice(0, 10) + "T12:00:00Z")) / 864e5;
  return diff <= 1 ? d : null;
}

function claimSeedPlan(db, user) {
  if (db.meta.seedClaimedBy) return false;
  const plan = { id: uid(), userId: user.id, examDate: SEED_PLAN.examDate, hoursPerDay: SEED_PLAN.hoursPerDay, mode: SEED_PLAN.mode, seeded: true, createdAt: now() };
  db.plans.push(plan);
  for (const t of SEED_PLAN.tasks) {
    db.tasks.push({ id: uid(), planId: plan.id, userId: user.id, date: t.date, title: t.title, minutes: t.minutes, domain: t.domain, topic: topicForTask(t), done: false, doneAt: null });
  }
  db.meta.seedClaimedBy = user.id;
  logEvent(db, user.id, "seed_plan_claimed", `${SEED_PLAN.tasks.length} tasks, exam ${SEED_PLAN.examDate}`);
  return true;
}

function generatePlan(db, user, { examDate, hoursPerDay, mode, today: todayStr }) {
  const today = new Date((todayStr || now().slice(0, 10)) + "T12:00:00Z");
  const exam = new Date(examDate + "T12:00:00Z");
  const days = Math.max(1, Math.round((exam - today) / 864e5));
  const minutesPerDay = Math.round(hoursPerDay * 60);
  const plan = { id: uid(), userId: user.id, examDate, hoursPerDay, mode, seeded: false, createdAt: now() };
  db.plans.push(plan);
  const tasks = [];
  const add = (date, title, minutes, domain) => {
    const t = { id: uid(), planId: plan.id, userId: user.id, date, title, minutes, domain, topic: topicForTask({ title }), done: false, doneAt: null };
    db.tasks.push(t); tasks.push(t);
  };
  const iso = (d) => d.toISOString().slice(0, 10);
  const dayAt = (i) => new Date(today.getTime() + i * 864e5);
  // Reserve the last ~20% of days (min 1) for timed exams + review; cram reserves more.
  const examDays = Math.max(1, Math.round(days * (mode === "cram" ? 0.35 : mode === "deep" ? 0.15 : 0.22)));
  const studyDays = Math.max(1, days - examDays);
  for (let i = 0; i < studyDays; i++) {
    const d = dayAt(i);
    const [topic, domain] = PLAN_TOPICS[i % PLAN_TOPICS.length];
    // Split the day's budget exactly — never schedule more than asked for.
    const learn = Math.max(10, Math.round(minutesPerDay * (mode === "deep" ? 0.55 : 0.5)));
    const practice = Math.max(5, Math.round(minutesPerDay * 0.3));
    const cards = minutesPerDay - learn - practice;
    add(iso(d), `Learn: ${topic}`, learn, domain);
    add(iso(d), `Practice questions: ${topic.split(":")[0]} (log misses by domain)`, practice, domain);
    if (cards >= 5) add(iso(d), "Flashcards + write 3 cards from today's misses", cards, domain);
  }
  for (let i = 0; i < examDays; i++) {
    const d = dayAt(studyDays + i);
    if (d >= exam) break;
    const last = i === examDays - 1;
    const examMinutes = Math.min(130, minutesPerDay);
    add(iso(d), last ? "Final timed practice exam (65Q) — target ≥ 85%, then stop" : `Timed practice exam #${i + 1} (65 questions, no pauses)`, examMinutes, "resilient");
    const review = minutesPerDay - examMinutes;
    if (review >= 15) add(iso(d), "Review every wrong answer; re-study worst domain", review, "secure");
  }
  return { plan, tasks };
}


// ---- Acronym Arcade: daily 10 terms, Leitner spaced repetition, streaks ----
const BOX_DAYS = [1, 2, 4, 7, 14, 30]; // days until a term resurfaces, by mastery box 0..5
const ARCADE_MODES = ["full", "def", "full", "type", "def", "full", "def", "type", "full", "def"];
function arcadeState(db, userId) {
  db.arcade = db.arcade || {};
  if (!db.arcade[userId]) db.arcade[userId] = { mastery: {}, streak: 0, bestStreak: 0, lastPlayedDate: null, totalScore: 0, history: [], todaySet: null };
  return db.arcade[userId];
}
function seededShuffle(arr, seedStr) {
  let h = 2166136261;
  for (const ch of seedStr) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  const rand = () => { h = Math.imul(h ^ (h >>> 15), 2246822519); h ^= h >>> 13; return ((h >>> 0) % 100000) / 100000; };
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function addDays(iso, days) { const d = new Date(iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); }
function pickDailySet(state, userId, today) {
  if (state.todaySet?.date === today) return state.todaySet;
  const terms = GLOSSARY.map((g) => g.term);
  const due = terms.filter((t) => state.mastery[t] && state.mastery[t].nextDue <= today)
    .sort((a, b) => state.mastery[a].box - state.mastery[b].box);
  const unseen = seededShuffle(terms.filter((t) => !state.mastery[t]), userId + today);
  const rest = terms.filter((t) => state.mastery[t] && state.mastery[t].nextDue > today)
    .sort((a, b) => (state.mastery[a].nextDue < state.mastery[b].nextDue ? -1 : 1));
  const picked = [...due, ...unseen, ...rest].slice(0, 10);
  state.todaySet = { date: today, items: picked.map((term, i) => {
    let mode = ARCADE_MODES[i % ARCADE_MODES.length];
    if (mode === "type" && !isTypeable(GLOSSARY_BY_TERM[term])) mode = hasExpansion(GLOSSARY_BY_TERM[term]) ? "full" : "def";
    if (mode === "full" && !hasExpansion(GLOSSARY_BY_TERM[term])) mode = "def";
    return { term, mode };
  }), completed: false, score: null, correct: null };
  return state.todaySet;
}
function arcadeSummary(state) {
  const boxes = Object.values(state.mastery);
  return {
    streak: state.streak, bestStreak: state.bestStreak, totalScore: state.totalScore,
    lastPlayedDate: state.lastPlayedDate,
    mastered: boxes.filter((m) => m.box >= 4).length,
    learning: boxes.filter((m) => m.box < 4).length,
    seen: boxes.length, glossaryTotal: GLOSSARY.length,
    history: state.history.slice(-7),
  };
}

function labsState(db, userId) {
  db.labs = db.labs || {};
  if (!db.labs[userId]) db.labs[userId] = { scenarios: {}, guided: {} };
  return db.labs[userId];
}

function userState(db, user) {
  const plans = db.plans.filter((p) => p.userId === user.id);
  const plan = plans[plans.length - 1] || null;
  const tasks = plan ? db.tasks.filter((t) => t.planId === plan.id).sort((a, b) => a.date.localeCompare(b.date)) : [];
  return {
    user: publicUser(user),
    plan,
    tasks,
    flashcardProgress: db.flashcardProgress.filter((f) => f.userId === user.id),
    customCards: db.customCards.filter((c) => c.userId === user.id),
    quizAttempts: db.quizAttempts.filter((q) => q.userId === user.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    quizProgress: (db.quizProgress || {})[user.id] || {},
    events: db.events.filter((e) => e.userId === user.id).slice(-50).reverse(),
    arcade: arcadeSummary(arcadeState(db, user.id)),
    labs: labsState(db, user.id),
  };
}

function adminDashboard(db) {
  const todayStr = now().slice(0, 10);
  const weekAgo = new Date(Date.now() - 7 * 864e5).toISOString();
  const activeOn = (pred) => new Set(db.events.filter(pred).map((e) => e.userId)).size;
  const signupsByDay = [];
  for (let i = 13; i >= 0; i--) {
    const day = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10);
    signupsByDay.push({ day, count: db.users.filter((u) => u.createdAt.slice(0, 10) === day).length });
  }
  const eventsByType = {};
  for (const e of db.events) eventsByType[e.type] = (eventsByType[e.type] || 0) + 1;
  const users = db.users.map((u) => {
    const plan = db.plans.filter((p) => p.userId === u.id).at(-1) || null;
    const tasks = plan ? db.tasks.filter((t) => t.planId === plan.id) : [];
    const quizzes = db.quizAttempts.filter((q) => q.userId === u.id);
    const cards = db.flashcardProgress.filter((f) => f.userId === u.id);
    const lastEvent = db.events.filter((e) => e.userId === u.id).at(-1);
    return {
      ...publicUser(u),
      examDate: plan?.examDate || null, mode: plan?.mode || null, hoursPerDay: plan?.hoursPerDay || null,
      tasksDone: tasks.filter((t) => t.done).length, tasksTotal: tasks.length,
      cardsKnown: cards.filter((c) => c.status === "known").length, cardsSeen: cards.length,
      quizCount: quizzes.length,
      quizBest: quizzes.length ? Math.max(...quizzes.map((q) => q.score)) : null,
      quizAvg: quizzes.length ? Math.round(quizzes.reduce((a, q) => a + (q.score / q.total) * 100, 0) / quizzes.length) : null,
      labsScenarios: Object.keys(db.labs?.[u.id]?.scenarios || {}).length,
      labsGuided: Object.values(db.labs?.[u.id]?.guided || {}).filter((g) => g.done).length,
      lastActiveAt: lastEvent?.createdAt || u.createdAt,
    };
  }).sort((a, b) => a.saaId.localeCompare(b.saaId));
  const emailOf = Object.fromEntries(db.users.map((u) => [u.id, `${u.saaId} ${u.name}`]));
  return {
    totals: {
      users: db.users.length,
      activeToday: activeOn((e) => e.createdAt.slice(0, 10) === todayStr),
      activeWeek: activeOn((e) => e.createdAt >= weekAgo),
      plans: db.plans.length,
      tasksDone: users.reduce((a, u) => a + u.tasksDone, 0),
      tasksTotal: users.reduce((a, u) => a + u.tasksTotal, 0),
      avgQuizPct: db.quizAttempts.length ? Math.round(db.quizAttempts.reduce((a, q) => a + (q.score / q.total) * 100, 0) / db.quizAttempts.length) : null,
      quizAttempts: db.quizAttempts.length,
      labsCompleted: users.reduce((a, u) => a + u.labsScenarios + u.labsGuided, 0),
    },
    signupsByDay, eventsByType, users,
    recentEvents: db.events.slice(-60).reverse().map((e) => ({ ...e, who: emailOf[e.userId] || "unknown" })),
  };
}

export async function POST(req) {
  let body;
  try { body = await req.json(); } catch { return err("Invalid JSON"); }
  const { action } = body || {};

  // Maintenance reset: only when SAA_RESET_KEY is set in the environment.
  if (action === "reset") {
    if (!process.env.SAA_RESET_KEY || body.key !== process.env.SAA_RESET_KEY) return err("Reset not enabled", 403);
    await saveDb(emptyDb());
    return NextResponse.json({ ok: true, reset: true });
  }
  if (action === "status") {
    return withDb(async (db) => noSave({
      ok: true, users: db.users.length, seedClaimed: Boolean(db.meta.seedClaimedBy),
      flashcards: FLASHCARDS.length, quizQuestions: QUESTION_BANK.length,
    }));
  }

  return withDb(async (db) => {
    const me = sessionUser(db, req);
    const requireAuth = () => { if (!me) throw Object.assign(new Error("Please sign in"), { status: 401 }); };

    try {
      switch (action) {
        case "register": {
          const name = String(body.name || "").trim();
          const email = String(body.email || "").trim().toLowerCase();
          const password = String(body.password || "");
          if (!name || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return err("Enter your name and a valid email");
          if (password.length < 8 || password.length > 200) return err("Password must be 8–200 characters");
          if (name.length > 80) return err("Name is too long");
          if (db.users.some((u) => u.email === email)) return err("An account with this email already exists — sign in instead");
          const isFirst = db.users.length === 0;
          const salt = crypto.randomBytes(16).toString("hex");
          const user = {
            id: uid(), saaId: `SAA-${String(db.meta.nextUserSeq++).padStart(4, "0")}`,
            name, email, salt, passwordHash: hashPassword(password, salt),
            isAdmin: isFirst, createdAt: now(), lastActiveAt: now(),
          };
          db.users.push(user);
          logEvent(db, user.id, "register", isFirst ? "first account — admin/owner" : "");
          const claimed = isFirst ? claimSeedPlan(db, user) : false;
          return withCookie(NextResponse.json({ ok: true, claimedSeedPlan: claimed, ...userState(db, user) }), startSession(db, user), req);
        }
        case "login": {
          const email = String(body.email || "").trim().toLowerCase();
          const user = db.users.find((u) => u.email === email);
          if (!user || !verifyPassword(String(body.password || ""), user)) return err("Email or password is incorrect", 401);
          user.lastActiveAt = now();
          logEvent(db, user.id, "login");
          return withCookie(NextResponse.json({ ok: true, ...userState(db, user) }), startSession(db, user), req);
        }
        case "logout": {
          if (me) { db.sessions = db.sessions.filter((s) => s.userId !== me.id); logEvent(db, me.id, "logout"); }
          const res = NextResponse.json({ ok: true });
          res.cookies.set("saa_session", "", { httpOnly: true, path: "/", maxAge: 0 });
          return res;
        }
        case "me": {
          if (!me) return noSave({ ok: true, user: null });
          return NextResponse.json({ ok: true, ...userState(db, me) });
        }
        case "createPlan": {
          requireAuth();
          const examDate = String(body.examDate || "");
          const hoursPerDay = Math.min(12, Math.max(0.25, Number(body.hoursPerDay) || 1.5));
          const mode = ["cram", "builder", "deep"].includes(body.mode) ? body.mode : "builder";
          const today = clientDate(body) || now().slice(0, 10);
          if (!/^\d{4}-\d{2}-\d{2}$/.test(examDate) || examDate <= today) return err("Pick a future exam date");
          const { plan, tasks } = generatePlan(db, me, { examDate, hoursPerDay, mode, today });
          logEvent(db, me.id, "plan_created", `${mode}, ${hoursPerDay}h/day, exam ${examDate}, ${tasks.length} tasks`);
          return NextResponse.json({ ok: true, plan, tasks });
        }
        case "toggleTask": {
          requireAuth();
          const task = db.tasks.find((t) => t.id === body.taskId && t.userId === me.id);
          if (!task) return err("Task not found", 404);
          task.done = !task.done;
          task.doneAt = task.done ? now() : null;
          logEvent(db, me.id, task.done ? "task_done" : "task_undone", task.title.slice(0, 80));
          return NextResponse.json({ ok: true, task });
        }
        case "markCard": {
          requireAuth();
          const status = body.status === "known" ? "known" : "learning";
          const cardOk = FLASHCARDS.some((c) => c.id === body.cardId) ||
            db.customCards.some((c) => c.id === body.cardId && c.userId === me.id);
          if (!cardOk) return err("Card not found", 404);
          const existing = db.flashcardProgress.find((f) => f.userId === me.id && f.cardId === body.cardId);
          if (existing) { existing.status = status; existing.updatedAt = now(); }
          else db.flashcardProgress.push({ userId: me.id, cardId: String(body.cardId), status, updatedAt: now() });
          logEvent(db, me.id, "flashcard_marked", `${body.cardId}:${status}`);
          return NextResponse.json({ ok: true });
        }
        case "addCustomCard": {
          requireAuth();
          const front = String(body.front || "").trim(), back = String(body.back || "").trim();
          if (!front || !back) return err("Both sides of the card are required");
          if (front.length > 500 || back.length > 2000) return err("Card text is too long");
          const domain = ["secure", "resilient", "performing", "cost"].includes(body.domain) ? body.domain : "secure";
          const card = { id: uid(), userId: me.id, front, back, domain, createdAt: now() };
          db.customCards.push(card);
          logEvent(db, me.id, "custom_card_added", front.slice(0, 80));
          return NextResponse.json({ ok: true, card });
        }
        case "saveQuizProgress": {
          requireAuth();
          const level = ["easy", "medium", "hard", "exam"].includes(body.level) ? body.level : null;
          if (!level) return err("Unknown quiz level");
          db.quizProgress = db.quizProgress || {};
          db.quizProgress[me.id] = db.quizProgress[me.id] || {};
          if (body.clear) {
            delete db.quizProgress[me.id][level];
          } else {
            const answers = {};
            for (const [qid, a] of Object.entries(body.answers || {}).slice(0, 200)) {
              if (QUESTION_BY_ID[qid] && Number.isInteger(a) && a >= 0 && a <= 3) answers[qid] = a;
            }
            const questionIds = Array.isArray(body.questionIds)
              ? body.questionIds.filter((id) => QUESTION_BY_ID[id]).slice(0, 100) : undefined;
            db.quizProgress[me.id][level] = {
              answers, questionIds,
              startedAt: typeof body.startedAt === "string" ? body.startedAt : undefined,
              updatedAt: now(),
            };
          }
          return NextResponse.json({ ok: true, quizProgress: db.quizProgress[me.id] });
        }
        case "submitQuiz": {
          requireAuth();
          // New stepped levels send {level, questionIds, answers}; the legacy
          // 24-question quiz sent {answers} only — keep grading that too.
          const level = ["easy", "medium", "hard", "exam"].includes(body.level) ? body.level : "legacy";
          const ids = Array.isArray(body.questionIds) && body.questionIds.length
            ? [...new Set(body.questionIds.filter((id) => QUESTION_BY_ID[id]))].slice(0, 100)
            : QUIZ.map((q) => q.id);
          if (!ids.length) return err("No valid questions submitted");
          const rawAnswers = Array.isArray(body.answers) ? body.answers : [];
          const answers = ids.map((_, i) => {
            const a = rawAnswers[i];
            return Number.isInteger(a) && a >= 0 && a <= 3 ? a : -1;
          });
          let score = 0; const byDomain = {};
          ids.forEach((id, i) => {
            const q = QUESTION_BY_ID[id];
            byDomain[q.domain] = byDomain[q.domain] || { correct: 0, total: 0 };
            byDomain[q.domain].total++;
            if (answers[i] === q.answer) { score++; byDomain[q.domain].correct++; }
          });
          const attempt = {
            id: uid(), userId: me.id, level, score, total: ids.length, byDomain,
            questionIds: ids, answers, createdAt: now(),
            ...(level === "exam" ? { scaledScore: scaledEstimate(score, ids.length) } : {}),
            ...(Number.isFinite(body.durationSec) ? { durationSec: Math.max(0, Math.round(body.durationSec)) } : {}),
          };
          db.quizAttempts.push(attempt);
          if (db.quizProgress?.[me.id]) delete db.quizProgress[me.id][level];
          logEvent(db, me.id, "quiz_submitted", `${level} ${score}/${ids.length}`);
          return NextResponse.json({ ok: true, attempt });
        }

        case "getArcade": {
          requireAuth();
          const today = clientDate(body) || now().slice(0, 10);
          const state = arcadeState(db, me.id);
          const todaySet = pickDailySet(state, me.id, today);
          return NextResponse.json({ ok: true, todaySet, summary: arcadeSummary(state) });
        }
        case "submitArcade": {
          requireAuth();
          const today = clientDate(body) || now().slice(0, 10);
          const state = arcadeState(db, me.id);
          const todaySet = pickDailySet(state, me.id, today);
          if (todaySet.completed) return NextResponse.json({ ok: true, todaySet, summary: arcadeSummary(state), alreadyCompleted: true });
          const results = Array.isArray(body.results) ? body.results : [];
          const modeByTerm = Object.fromEntries(todaySet.items.map((i) => [i.term, i.mode]));
          const seenTerms = new Set();
          let score = 0, correct = 0;
          for (const r of results) {
            if (!(r.term in modeByTerm) || seenTerms.has(r.term)) continue;
            seenTerms.add(r.term);
            r.mode = modeByTerm[r.term]; // score by the server-assigned mode, never the client's claim
            const m = state.mastery[r.term] || { box: 0, seen: 0, correct: 0, nextDue: today };
            m.seen++;
            if (r.correct) { m.correct++; correct++; score += r.mode === "type" ? 20 : 10; m.box = Math.min(5, m.box + 1); }
            else { m.box = 0; }
            m.nextDue = addDays(today, BOX_DAYS[m.box]);
            state.mastery[r.term] = m;
          }
          todaySet.completed = true; todaySet.score = score; todaySet.correct = correct;
          if (state.lastPlayedDate === addDays(today, -1)) state.streak += 1;
          else if (state.lastPlayedDate !== today) state.streak = 1;
          state.bestStreak = Math.max(state.bestStreak, state.streak);
          state.lastPlayedDate = today;
          state.totalScore += score;
          state.history.push({ date: today, score, correct, total: todaySet.items.length });
          logEvent(db, me.id, "arcade_played", `${correct}/${todaySet.items.length} correct, ${score} pts, streak ${state.streak}`);
          return NextResponse.json({ ok: true, todaySet, summary: arcadeSummary(state) });
        }
        case "arcadeMatch": {
          requireAuth();
          const state = arcadeState(db, me.id);
          const today = clientDate(body) || now().slice(0, 10);
          const bonus = state.lastMatchDate === today ? 0 : 30;
          if (bonus) {
            state.lastMatchDate = today;
            state.totalScore += bonus;
            logEvent(db, me.id, "arcade_match", `match-pairs completed in ${Math.max(0, Math.round(Number(body.seconds) || 0))}s, +${bonus} pts`);
          }
          return NextResponse.json({ ok: true, bonus, summary: arcadeSummary(state) });
        }
        case "submitScenario": {
          requireAuth();
          const scenario = SCENARIO_BY_ID[body.scenarioId];
          if (!scenario) return err("Unknown scenario", 404);
          const total = scenarioTotal(scenario);
          const score = Math.max(0, Math.min(total, Math.round(Number(body.score) || 0)));
          const labs = labsState(db, me.id);
          const prev = labs.scenarios[scenario.id];
          labs.scenarios[scenario.id] = {
            best: Math.max(prev?.best || 0, score), total,
            attempts: (prev?.attempts || 0) + 1, completedAt: now(),
          };
          logEvent(db, me.id, "lab_scenario_completed", `${scenario.title} ${score}/${total}`);
          return NextResponse.json({ ok: true, labs });
        }
        case "completeGuidedLab": {
          requireAuth();
          const lab = GUIDED_BY_ID[body.labId];
          if (!lab) return err("Unknown lab", 404);
          const labs = labsState(db, me.id);
          if (body.done === false) {
            delete labs.guided[lab.id];
            logEvent(db, me.id, "lab_guided_unmarked", lab.title);
          } else {
            const checkTotal = lab.checks.length;
            const checkScore = Math.max(0, Math.min(checkTotal, Math.round(Number(body.checkScore) || 0)));
            labs.guided[lab.id] = { done: true, completedAt: now(), checkScore, checkTotal };
            logEvent(db, me.id, "lab_guided_completed", `${lab.title} (checks ${checkScore}/${checkTotal})`);
          }
          return NextResponse.json({ ok: true, labs });
        }
        case "updateProfile": {
          requireAuth();
          const name = String(body.name || "").trim();
          if (!name) return err("Display name cannot be empty");
          if (body.examDate && (!/^\d{4}-\d{2}-\d{2}$/.test(String(body.examDate)) ||
              String(body.examDate) < now().slice(0, 10))) return err("Pick a valid future exam date");
          me.name = name.slice(0, 80);
          let plan = db.plans.filter((p) => p.userId === me.id).at(-1) || null;
          if (body.examDate && plan) plan.examDate = String(body.examDate);
          logEvent(db, me.id, "profile_updated", plan && body.examDate ? `exam ${body.examDate}` : "");
          return NextResponse.json({ ok: true, user: publicUser(me), plan });
        }
        case "deleteAccount": {
          requireAuth();
          if (!verifyPassword(String(body.password || ""), me)) return err("Password is incorrect", 401);
          if (me.isAdmin && db.users.length > 1 && db.users.filter((u) => u.isAdmin).length <= 1)
            return err("Promote another admin before deleting the last admin account");
          const uidToDelete = me.id;
          db.users = db.users.filter((u) => u.id !== uidToDelete);
          db.sessions = db.sessions.filter((s) => s.userId !== uidToDelete);
          db.plans = db.plans.filter((p) => p.userId !== uidToDelete);
          db.tasks = db.tasks.filter((t) => t.userId !== uidToDelete);
          db.flashcardProgress = db.flashcardProgress.filter((f) => f.userId !== uidToDelete);
          db.customCards = db.customCards.filter((c) => c.userId !== uidToDelete);
          db.quizAttempts = db.quizAttempts.filter((q) => q.userId !== uidToDelete);
          db.events = db.events.filter((e) => e.userId !== uidToDelete);
          if (db.arcade) delete db.arcade[uidToDelete];
          if (db.labs) delete db.labs[uidToDelete];
          if (db.quizProgress) delete db.quizProgress[uidToDelete];
          if (db.users.length === 0) { db.meta.seedClaimedBy = null; db.meta.nextUserSeq = 1; }
          const res = NextResponse.json({ ok: true, deleted: true });
          res.cookies.set("saa_session", "", { httpOnly: true, path: "/", maxAge: 0 });
          return res;
        }
        case "admin": {
          requireAuth();
          if (!me.isAdmin) return err("Admin access only", 403);
          return noSave({ ok: true, dashboard: adminDashboard(db) });
        }
        case "setAdmin": {
          requireAuth();
          if (!me.isAdmin) return err("Admin access only", 403);
          const target = db.users.find((u) => u.id === body.userId);
          if (!target) return err("User not found", 404);
          if (!body.isAdmin && db.users.filter((u) => u.isAdmin).length <= 1 && target.isAdmin) return err("Cannot demote the last admin");
          target.isAdmin = Boolean(body.isAdmin);
          logEvent(db, me.id, target.isAdmin ? "admin_promoted" : "admin_demoted", target.saaId);
          return NextResponse.json({ ok: true, dashboard: adminDashboard(db) });
        }
        default:
          return err(`Unknown action: ${action}`);
      }
    } catch (e) {
      return err(e.message || "Server error", e.status || 500);
    }
  });
}
