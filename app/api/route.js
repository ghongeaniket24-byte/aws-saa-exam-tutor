import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { withDb, emptyDb, saveDb } from "../../lib/db.js";
import { FLASHCARDS, QUIZ, SEED_PLAN, PLAN_TOPICS } from "../../lib/content.js";
import { topicForTask } from "../../lib/resources.js";
import { GLOSSARY, GLOSSARY_BY_TERM, hasExpansion } from "../../lib/glossary.js";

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
const err = (message, status = 400) => NextResponse.json({ ok: false, error: message }, { status });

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

function generatePlan(db, user, { examDate, hoursPerDay, mode }) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const exam = new Date(examDate + "T00:00:00");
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
  // Reserve the last ~20% of days (min 1) for timed exams + review; cram reserves more.
  const examDays = Math.max(1, Math.round(days * (mode === "cram" ? 0.35 : mode === "deep" ? 0.15 : 0.22)));
  const studyDays = Math.max(1, days - examDays);
  for (let i = 0; i < studyDays; i++) {
    const d = new Date(today.getTime() + i * 864e5);
    const [topic, domain] = PLAN_TOPICS[i % PLAN_TOPICS.length];
    const learn = Math.max(20, Math.round(minutesPerDay * (mode === "deep" ? 0.55 : 0.5)));
    const practice = Math.max(10, Math.round(minutesPerDay * 0.3));
    const cards = Math.max(10, minutesPerDay - learn - practice);
    add(iso(d), `Learn: ${topic}`, learn, domain);
    add(iso(d), `Practice questions: ${topic.split(":")[0]} (log misses by domain)`, practice, domain);
    add(iso(d), "Flashcards + write 3 cards from today's misses", cards, domain);
  }
  for (let i = 0; i < examDays; i++) {
    const d = new Date(today.getTime() + (studyDays + i) * 864e5);
    if (d >= exam) break;
    const last = i === examDays - 1;
    add(iso(d), last ? "Final timed practice exam (65Q) — target ≥ 85%, then stop" : `Timed practice exam #${i + 1} (65 questions, no pauses)`, Math.min(130, minutesPerDay), "resilient");
    if (minutesPerDay > 60) add(iso(d), "Review every wrong answer; re-study worst domain", Math.max(20, minutesPerDay - 90), "secure");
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
    if (mode !== "def" && !hasExpansion(GLOSSARY_BY_TERM[term])) mode = "def";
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
    events: db.events.filter((e) => e.userId === user.id).slice(-50).reverse(),
    arcade: arcadeSummary(arcadeState(db, user.id)),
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
    const tasks = db.tasks.filter((t) => t.userId === u.id);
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
      tasksDone: db.tasks.filter((t) => t.done).length,
      tasksTotal: db.tasks.length,
      avgQuizPct: db.quizAttempts.length ? Math.round(db.quizAttempts.reduce((a, q) => a + (q.score / q.total) * 100, 0) / db.quizAttempts.length) : null,
      quizAttempts: db.quizAttempts.length,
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
    return withDb(async (db) => NextResponse.json({
      ok: true, users: db.users.length, seedClaimed: Boolean(db.meta.seedClaimedBy),
      flashcards: FLASHCARDS.length, quizQuestions: QUIZ.length, __save: false,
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
          if (password.length < 8) return err("Password must be at least 8 characters");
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
          if (!me) return NextResponse.json({ ok: true, user: null, __save: false });
          return NextResponse.json({ ok: true, ...userState(db, me) });
        }
        case "createPlan": {
          requireAuth();
          const examDate = String(body.examDate || "");
          const hoursPerDay = Math.min(12, Math.max(0.25, Number(body.hoursPerDay) || 1.5));
          const mode = ["cram", "builder", "deep"].includes(body.mode) ? body.mode : "builder";
          if (!/^\d{4}-\d{2}-\d{2}$/.test(examDate) || new Date(examDate) <= new Date()) return err("Pick a future exam date");
          const { plan, tasks } = generatePlan(db, me, { examDate, hoursPerDay, mode });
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
          const card = { id: uid(), userId: me.id, front, back, domain: body.domain || "secure", createdAt: now() };
          db.customCards.push(card);
          logEvent(db, me.id, "custom_card_added", front.slice(0, 80));
          return NextResponse.json({ ok: true, card });
        }
        case "submitQuiz": {
          requireAuth();
          const answers = Array.isArray(body.answers) ? body.answers : [];
          let score = 0; const byDomain = {};
          QUIZ.forEach((q, i) => {
            byDomain[q.domain] = byDomain[q.domain] || { correct: 0, total: 0 };
            byDomain[q.domain].total++;
            if (answers[i] === q.answer) { score++; byDomain[q.domain].correct++; }
          });
          const attempt = { id: uid(), userId: me.id, score, total: QUIZ.length, byDomain, answers, createdAt: now() };
          db.quizAttempts.push(attempt);
          logEvent(db, me.id, "quiz_submitted", `${score}/${QUIZ.length}`);
          return NextResponse.json({ ok: true, attempt });
        }

        case "getArcade": {
          requireAuth();
          const today = /^\d{4}-\d{2}-\d{2}$/.test(body.date || "") ? body.date : now().slice(0, 10);
          const state = arcadeState(db, me.id);
          const todaySet = pickDailySet(state, me.id, today);
          return NextResponse.json({ ok: true, todaySet, summary: arcadeSummary(state) });
        }
        case "submitArcade": {
          requireAuth();
          const today = /^\d{4}-\d{2}-\d{2}$/.test(body.date || "") ? body.date : now().slice(0, 10);
          const state = arcadeState(db, me.id);
          const todaySet = pickDailySet(state, me.id, today);
          if (todaySet.completed) return NextResponse.json({ ok: true, todaySet, summary: arcadeSummary(state), alreadyCompleted: true });
          const results = Array.isArray(body.results) ? body.results : [];
          const valid = new Set(todaySet.items.map((i) => i.term));
          let score = 0, correct = 0;
          for (const r of results) {
            if (!valid.has(r.term)) continue;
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
          const bonus = 30;
          state.totalScore += bonus;
          logEvent(db, me.id, "arcade_match", `match-pairs completed in ${Math.max(0, Math.round(Number(body.seconds) || 0))}s, +${bonus} pts`);
          return NextResponse.json({ ok: true, bonus, summary: arcadeSummary(state) });
        }
        case "updateProfile": {
          requireAuth();
          const name = String(body.name || "").trim();
          if (!name) return err("Display name cannot be empty");
          me.name = name.slice(0, 80);
          let plan = db.plans.filter((p) => p.userId === me.id).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))[0] || null;
          if (body.examDate) {
            if (!/^\d{4}-\d{2}-\d{2}$/.test(String(body.examDate))) return err("Pick a valid exam date");
            if (plan) plan.examDate = String(body.examDate);
          }
          logEvent(db, me.id, "profile_updated", plan && body.examDate ? `exam ${body.examDate}` : "");
          return NextResponse.json({ ok: true, user: publicUser(me), plan });
        }
        case "admin": {
          requireAuth();
          if (!me.isAdmin) return err("Admin access only", 403);
          return NextResponse.json({ ok: true, dashboard: adminDashboard(db), __save: false });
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
