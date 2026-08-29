/* ============================================================
   LinguaSocial · доменная модель
   (зеркалит prisma/schema.prisma для реального деплоя)
   ============================================================ */

export type Role = "STUDENT" | "TEACHER" | "ADMIN";
export type CEFR = "A1" | "A2" | "B1" | "B2";

export interface User {
  id: string;
  role: Role;
  /** Конфиденциально: видно только TEACHER/ADMIN (canViewFullName) */
  fullName: string;
  /** Публично для сверстников */
  displayName: string;
  hue: number;
  groupId: string | null;
  cefr: CEFR;
  guardianConsent: boolean;
  lastActiveAt: number;
  createdAt: number;
}

export interface Group {
  id: string;
  name: string;
  teacherId: string;
}

/* ---------- content ---------- */
export type TaskKind = "choice" | "fill" | "build";

export interface Question {
  id: string;
  prompt: string;
  kind: TaskKind;
  options?: string[];
  answer: string;
  hint?: string;
}

export interface Task {
  id: string;
  title: string;
  points: number;
  questions: Question[];
}

export interface Unit {
  id: string;
  title: string;
  subtitle: string;
  tasks: Task[];
}

export interface Course {
  id: string;
  title: string;
  language: string;
  cefr: CEFR;
  units: Unit[];
}

export interface TaskResult {
  id: string;
  userId: string;
  unitId: string;
  taskId: string;
  score: number; // 0..100
  at: number;
}

/* ---------- mechanics ---------- */
/** Append-only лог баллов: записи никогда не изменяются и не удаляются */
export interface LedgerEntry {
  id: string;
  userId: string;
  points: number;
  reason: string;
  at: number;
}

export type BadgeMetric = "points" | "streak" | "reviewsGiven" | "questsDone" | "reflections";

export interface BadgeRule {
  id: string;
  title: string;
  description: string;
  metric: BadgeMetric;
  threshold: number;
  hue: number;
}

/* ---------- social ---------- */
export interface Tandem {
  id: string;
  groupId: string;
  strongId: string;
  weakId: string;
  createdAt: number;
}

export interface QuestRole {
  name: string;
  takenBy: string | null;
  done: boolean;
}

export interface Quest {
  id: string;
  groupId: string;
  title: string;
  description: string;
  roles: QuestRole[];
  bonus: number;
  status: "open" | "done";
  contributions: string[];
}

export interface DocRevision {
  id: string;
  groupId: string;
  authorId: string;
  text: string;
  at: number;
}

export interface ReviewScore {
  criteria: string;
  value: number; // 0..3
}

export interface PeerReviewEntry {
  reviewerId: string;
  scores: ReviewScore[];
  comment: string;
  at: number;
}

export interface PeerText {
  id: string;
  groupId: string;
  authorId: string;
  title: string;
  text: string;
  reviews: PeerReviewEntry[];
  at: number;
}

export interface ChatMessage {
  id: string;
  groupId: string;
  authorId: string;
  text: string;
  at: number;
  hidden: boolean;
  autoHidden: boolean;
}

/* ---------- moderation ---------- */
export interface QueueItem {
  id: string;
  messageId: string;
  reason: string;
  status: "pending" | "approved" | "removed";
  at: number;
}

/** Append-only журнал безопасности: никогда не удаляется */
export interface SafetyLogEntry {
  id: string;
  actorId: string; // 'system' допустим
  action: string;
  target: string;
  reason: string;
  at: number;
}

/* ---------- reflection ---------- */
export type ReflectionType = "learned" | "hard" | "improve";

export interface ReflectionEntry {
  id: string;
  userId: string;
  type: ReflectionType;
  text: string;
  at: number;
}

export interface ChecklistState {
  userId: string;
  /** canDoId -> 0 нет / 1 почти / 2 уверенно */
  items: Record<string, number>;
  updatedAt: number;
}

export interface CanDoItem {
  id: string;
  text: string;
  cefr: CEFR;
}

/* ---------- DB ---------- */
export interface DB {
  version: number;
  sessionId: string | null;
  users: User[];
  groups: Group[];
  courses: Course[];
  taskResults: TaskResult[];
  ledger: LedgerEntry[];
  badgeRules: BadgeRule[];
  tandems: Tandem[];
  quests: Quest[];
  docRevisions: DocRevision[];
  peerTexts: PeerText[];
  messages: ChatMessage[];
  queue: QueueItem[];
  safetyLog: SafetyLogEntry[];
  reflections: ReflectionEntry[];
  checklists: ChecklistState[];
  canDoList: CanDoItem[];
  stopwords: string[];
}
