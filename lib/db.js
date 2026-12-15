// Data layer. Production: a single private Vercel Blob JSON document
// (server-only BLOB_READ_WRITE_TOKEN, auto-injected when a Blob store is
// connected to the Vercel project). Local dev without the token falls back
// to ./data/db.json so `npm run dev` works with zero setup.
//
// The document mirrors the relational schema in supabase/migrations/0001_saa.sql
// (saa_users, saa_plans, saa_tasks, saa_flashcard_progress, saa_quiz_attempts,
// saa_events) so it can be migrated to Supabase/Postgres without reshaping data.
import fs from "node:fs";
import path from "node:path";

const BLOB_PATH = "saa-tutor/db.json";

export function emptyDb() {
  return {
    meta: { nextUserSeq: 1, seedClaimedBy: null, createdAt: new Date().toISOString() },
    users: [],            // {id, saaId, name, email, passwordHash, salt, isAdmin, createdAt, lastActiveAt}
    sessions: [],         // {tokenHash, userId, expiresAt}
    plans: [],            // {id, userId, examDate, hoursPerDay, mode, createdAt, seeded}
    tasks: [],            // {id, planId, userId, date, title, minutes, domain, done, doneAt}
    flashcardProgress: [],// {userId, cardId, status: known|learning, updatedAt}
    customCards: [],      // {id, userId, front, back, domain, createdAt}
    quizAttempts: [],     // {id, userId, level, score, total, byDomain, questionIds, answers, scaledScore?, durationSec?, createdAt}
    quizProgress: {},     // {userId: {levelId: {answers:{questionId:optionIndex}, questionIds?[], startedAt?, updatedAt}}}
    events: [],           // {id, userId, type, detail, createdAt}
    arcade: {},           // {userId: {mastery:{term:{box,seen,correct,nextDue}}, streak, bestStreak, lastPlayedDate, totalScore, history:[], todaySet}}
    labs: {},             // {userId: {scenarios:{id:{best,total,attempts,completedAt}}, guided:{id:{done,completedAt,checkScore,checkTotal}}}}
  };
}

const useBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);
const localFile = () => path.join(process.cwd(), "data", "db.json");

export async function loadDb() {
  if (useBlob()) {
    const { get } = await import("@vercel/blob");
    try {
      const res = await get(BLOB_PATH, { access: "private", useCache: false });
      if (!res || res.statusCode !== 200 || !res.stream) return emptyDb();
      const text = await new Response(res.stream).text();
      return { ...emptyDb(), ...JSON.parse(text) };
    } catch (e) {
      if (String(e?.message || e).toLowerCase().includes("not found")) return emptyDb();
      throw e;
    }
  }
  try {
    return { ...emptyDb(), ...JSON.parse(fs.readFileSync(localFile(), "utf8")) };
  } catch {
    return emptyDb();
  }
}

export async function saveDb(db) {
  db.events = db.events.slice(-5000);
  const body = JSON.stringify(db);
  if (useBlob()) {
    const { put } = await import("@vercel/blob");
    await put(BLOB_PATH, body, {
      access: "private",
      contentType: "application/json",
      addRandomSuffix: false,
      allowOverwrite: true,
      cacheControlMaxAge: 0,
    });
    return;
  }
  fs.mkdirSync(path.dirname(localFile()), { recursive: true });
  fs.writeFileSync(localFile(), body);
}

// Serialize read-modify-write cycles within an instance; the app is low-traffic
// and every mutation is a small JSON document, so this keeps writes consistent.
let queue = Promise.resolve();
export function withDb(fn) {
  const run = async () => {
    const db = await loadDb();
    const result = await fn(db);
    if (result?.__save !== false) await saveDb(db);
    return result;
  };
  queue = queue.then(run, run);
  return queue;
}
