import type {
  BadgeRule,
  CEFR,
  DB,
  PeerText,
  Quest,
  ReflectionType,
  Role,
  Unit,
  User,
} from "./types";

let counter = 0;
export function uid(prefix: string): string {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter}-${Math.random().toString(36).slice(2, 6)}`;
}

export const DAY = 86_400_000;
export const now = () => Date.now();

export function timeAgo(ts: number): string {
  const d = now() - ts;
  if (d < 60_000) return "только что";
  if (d < 3_600_000) return `${Math.floor(d / 60_000)} мин назад`;
  if (d < DAY) return `${Math.floor(d / 3_600_000)} ч назад`;
  const days = Math.floor(d / DAY);
  if (days === 1) return "вчера";
  return `${days} дн. назад`;
}

export function clockTime(ts: number): string {
  return new Date(ts).toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
}

export function dayKey(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

export function sameDay(a: number, b: number): boolean {
  return dayKey(a) === dayKey(b);
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] ?? "")
    .join("")
    .toUpperCase();
}

/* ============================================================
   МОДУЛЬ mechanics · чистые функции
   ============================================================ */

export const LEVELS = [
  { min: 0, name: "Росток слов", short: "Росток" },
  { min: 60, name: "Собиратель фраз", short: "Фразы" },
  { min: 150, name: "Строитель предложений", short: "Строитель" },
  { min: 300, name: "Архитектор текстов", short: "Архитектор" },
  { min: 520, name: "Мастер диалога", short: "Мастер" },
  { min: 800, name: "Знаток языка", short: "Знаток" },
  { min: 1150, name: "Хранитель LinguaSocial", short: "Хранитель" },
];

/** Расчётный уровень — чистая функция от суммы баллов */
export function levelFromPoints(points: number) {
  let index = 0;
  for (let i = 0; i < LEVELS.length; i++) if (points >= LEVELS[i].min) index = i;
  const cur = LEVELS[index];
  const next = LEVELS[index + 1] ?? null;
  const span = next ? next.min - cur.min : 1;
  const progress = next ? Math.min(1, (points - cur.min) / span) : 1;
  return { index, name: cur.name, short: cur.short, next, progress, levelNo: index + 1 };
}

export function pointsOf(db: DB, userId: string): number {
  return db.ledger.filter((e) => e.userId === userId).reduce((s, e) => s + e.points, 0);
}

export function weekPoints(db: DB, userId: string, weekOffset: number): number {
  const from = now() - (weekOffset + 1) * 7 * DAY;
  const to = now() - weekOffset * 7 * DAY;
  return db.ledger
    .filter((e) => e.userId === userId && e.at > from && e.at <= to)
    .reduce((s, e) => s + e.points, 0);
}

/** «Личный прогресс»: сравнение со своим прошлым (7 дней к предыдущим 7) */
export function growthInfo(db: DB, userId: string) {
  const cur = weekPoints(db, userId, 0);
  const prev = weekPoints(db, userId, 1);
  const pct = prev > 0 ? Math.round(((cur - prev) / prev) * 100) : cur > 0 ? 100 : 0;
  return { cur, prev, pct, delta: cur - prev };
}

export function personalRating(db: DB) {
  return db.users
    .filter((u) => u.role === "STUDENT")
    .map((u) => ({ user: u, total: pointsOf(db, u.id), ...growthInfo(db, u.id) }))
    .sort((a, b) => b.pct - a.pct || b.delta - a.delta);
}

/** Командный рейтинг — группы, НЕ единый публичный топ по классу */
export function teamRating(db: DB) {
  return db.groups
    .map((g) => {
      const members = db.users.filter((u) => u.groupId === g.id);
      const total = members.reduce((s, m) => s + pointsOf(db, m.id), 0);
      const week = members.reduce((s, m) => s + weekPoints(db, m.id, 0), 0);
      return { group: g, members: members.length, total, avg: members.length ? Math.round(total / members.length) : 0, week };
    })
    .sort((a, b) => b.avg - a.avg);
}

export function activeDaysStreak(db: DB, userId: string): number {
  const days = new Set(db.ledger.filter((e) => e.userId === userId).map((e) => dayKey(e.at)));
  let streak = 0;
  let cursor = now();
  if (!days.has(dayKey(cursor))) cursor -= DAY; // сегодня ещё может не быть активности
  while (days.has(dayKey(cursor))) {
    streak += 1;
    cursor -= DAY;
  }
  return streak;
}

/** Роль «языковой наставник»: устойчивый прогресс 2 недели подряд + база баллов */
export function isMentor(db: DB, userId: string): boolean {
  const w0 = weekPoints(db, userId, 0);
  const w1 = weekPoints(db, userId, 1);
  const w2 = weekPoints(db, userId, 2);
  return w0 > 0 && w1 > 0 && w2 > 0 && w0 >= w1 && pointsOf(db, userId) >= 250;
}

export function metricValue(db: DB, userId: string, metric: BadgeRule["metric"]): number {
  switch (metric) {
    case "points":
      return pointsOf(db, userId);
    case "streak":
      return activeDaysStreak(db, userId);
    case "reviewsGiven":
      return db.peerTexts.reduce((s, t) => s + t.reviews.filter((r) => r.reviewerId === userId).length, 0);
    case "questsDone": {
      const u = db.users.find((x) => x.id === userId);
      return db.quests.filter((q) => q.groupId === u?.groupId && q.status === "done" && q.contributions.includes(userId)).length;
    }
    case "reflections":
      return db.reflections.filter((r) => r.userId === userId).length;
  }
}

export function evaluateBadges(db: DB, userId: string) {
  return db.badgeRules.map((rule) => {
    const value = metricValue(db, userId, rule.metric);
    return { rule, value, earned: value >= rule.threshold };
  });
}

/* ============================================================
   МОДУЛЬ content · адаптивное ветвление (чистая функция)
   ============================================================ */

export interface UnitState {
  locked: boolean;
  lockReason: string | null;
  /** score < 60% по последним 3 заданиям юнита → рекомендовать повтор */
  adviseRepeat: boolean;
  bestByTask: Record<string, number>;
  doneCount: number;
  last3: number[];
}

export function unitState(db: DB, userId: string, course: { units: Unit[] }, unitIndex: number): UnitState {
  const unit = course.units[unitIndex];
  const results = db.taskResults.filter((r) => r.userId === userId && r.unitId === unit.id);
  const bestByTask: Record<string, number> = {};
  for (const r of results) bestByTask[r.taskId] = Math.max(bestByTask[r.taskId] ?? 0, r.score);
  const doneCount = unit.tasks.filter((t) => bestByTask[t.id] !== undefined).length;

  const last3 = results.slice(-3).map((r) => r.score);
  const adviseRepeat = last3.length >= 3 && last3.reduce((s, x) => s + x, 0) / last3.length < 60;

  let locked = false;
  let lockReason: string | null = null;
  if (unitIndex > 0) {
    const prev = unitState(db, userId, course, unitIndex - 1);
    const prevUnit = course.units[unitIndex - 1];
    if (prev.adviseRepeat) {
      locked = true;
      lockReason = `Повторите «${prevUnit.title}»: средний результат последних заданий ниже 60%`;
    } else if (prev.doneCount < prevUnit.tasks.length) {
      locked = true;
      lockReason = `Сначала завершите все задания юнита «${prevUnit.title}»`;
    }
  }
  return { locked, lockReason, adviseRepeat, bestByTask, doneCount, last3 };
}

/* ============================================================
   МОДУЛЬ social · тандемы по ZPD
   ============================================================ */

export function matchTandems(db: DB, groupId: string) {
  const students = db.users
    .filter((u) => u.groupId === groupId)
    .map((u) => ({ u, p: pointsOf(db, u.id) }))
    .sort((a, b) => b.p - a.p);
  const pairs: { strong: User; weak: User }[] = [];
  for (let i = 0; i < Math.floor(students.length / 2); i++) {
    pairs.push({ strong: students[i].u, weak: students[students.length - 1 - i].u });
  }
  return pairs;
}

export function questProgress(q: Quest): number {
  const done = q.roles.filter((r) => r.done).length;
  return q.roles.length ? Math.round((done / q.roles.length) * 100) : 0;
}

export function reviewAverage(t: PeerText): number | null {
  if (!t.reviews.length) return null;
  const all = t.reviews.flatMap((r) => r.scores.map((s) => s.value));
  return Math.round((all.reduce((s, v) => s + v, 0) / all.length) * 10) / 10;
}

/* ============================================================
   МОДУЛЬ users / moderation · видимость и фильтры
   ============================================================ */

/** fullName видят только TEACHER и ADMIN — применяется во всём UI */
export function canViewFullName(role: Role): boolean {
  return role === "TEACHER" || role === "ADMIN";
}

export function visibleName(viewerRole: Role, user: User): string {
  return canViewFullName(viewerRole) ? user.fullName : user.displayName;
}

export function filterText(text: string, stopwords: string[]): string[] {
  const lower = text.toLowerCase();
  return stopwords.filter((w) => w.trim() && lower.includes(w.trim().toLowerCase()));
}

export function inactiveStudents(db: DB, days = 7): { user: User; days: number }[] {
  return db.users
    .filter((u) => u.role === "STUDENT")
    .map((u) => ({ user: u, days: Math.floor((now() - u.lastActiveAt) / DAY) }))
    .filter((x) => x.days >= days)
    .sort((a, b) => b.days - a.days);
}

export function canWriteReflection(db: DB, userId: string, type: ReflectionType): boolean {
  return !db.reflections.some((r) => r.userId === userId && r.type === type && sameDay(r.at, now()));
}

export function lastDocRevision(db: DB, groupId: string) {
  const revs = db.docRevisions.filter((r) => r.groupId === groupId);
  return revs.length ? revs[revs.length - 1] : null;
}

export function studentById(db: DB, id: string | null | undefined): User | undefined {
  return db.users.find((u) => u.id === id);
}

export function groupById(db: DB, id: string | null | undefined) {
  return db.groups.find((g) => g.id === id);
}

export const CEFR_LABEL: Record<CEFR, string> = {
  A1: "A1 · Breakthrough",
  A2: "A2 · Waystage",
  B1: "B1 · Threshold",
  B2: "B2 · Vantage",
};
