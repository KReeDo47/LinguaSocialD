import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";
import { buildSeed } from "./seed";
import { canWriteReflection, filterText, matchTandems, now, sameDay, uid } from "./logic";
import type { DB, Quest, ReflectionType, ReviewScore, Task, User } from "./types";

const LS_KEY = "linguasocial-db-v3";

function loadDB(): DB {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DB;
      if (parsed.version === 3) return parsed;
    }
  } catch {
    /* повреждённое хранилище — пересеваем */
  }
  return buildSeed();
}

export interface Toast {
  id: string;
  text: string;
  tone: "ok" | "warn" | "err";
}

interface AppCtx {
  db: DB;
  me: User | null;
  toasts: Toast[];
  toast: (text: string, tone?: Toast["tone"]) => void;
  login: (userId: string) => void;
  logout: () => void;
  createStudent: (data: { fullName: string; displayName: string; groupId: string; cefr: User["cefr"]; consent: boolean }) => { ok: boolean; error?: string };
  submitTask: (unitId: string, task: Task, score: number) => number;
  saveDoc: (text: string, restoredFrom?: string) => void;
  submitPeerText: (title: string, text: string) => { ok: boolean; hits: string[] };
  giveReview: (textId: string, scores: ReviewScore[], comment: string) => { ok: boolean; hits: string[] };
  sendMessage: (text: string) => { hidden: boolean; hits: string[] };
  peerReply: (excludeId?: string) => void;
  moderate: (queueId: string, decision: "approved" | "removed") => void;
  writeReflection: (type: ReflectionType, text: string) => { ok: boolean };
  setChecklist: (itemId: string, value: number) => void;
  takeRole: (questId: string, roleName: string) => void;
  completeRole: (questId: string, roleName: string) => void;
  createQuest: (groupId: string, title: string, description: string) => void;
  remixTandems: (groupId: string) => void;
  saveBadgeRule: (ruleId: string, threshold: number) => void;
  addStopword: (word: string) => void;
  removeStopword: (word: string) => void;
  resetDemo: () => void;
}

const Ctx = createContext<AppCtx | null>(null);

const CANNED_REPLIES = [
  "Good idea! Let's do it 💪",
  "Кто потренирует со мной в тандеме сегодня?",
  "Nice! За такое и баллы не жалко 😄",
  "А можно после уроков созвониться на 10 минут?",
  "I agree! Записываю в наш план квеста.",
  "Спасибо! Now everything is clear ✨",
];

export function AppProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = useState<DB>(loadDB);
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify(db));
    } catch {
      /* квота — игнорируем */
    }
  }, [db]);

  const toast = useCallback((text: string, tone: Toast["tone"] = "ok") => {
    const id = uid("t");
    setToasts((ts) => [...ts, { id, text, tone }]);
    window.setTimeout(() => setToasts((ts) => ts.filter((t) => t.id !== id)), 3800);
  }, []);

  const me = db.users.find((u) => u.id === db.sessionId) ?? null;
  const meId = me?.id ?? "system";

  const touch = (list: User[], userId: string): User[] =>
    list.map((u) => (u.id === userId ? { ...u, lastActiveAt: now() } : u));

  /* ---------- auth (имитация NextAuth session) ---------- */
  const login = useCallback((userId: string) => {
    setDb((p) => ({ ...p, sessionId: userId, users: touch(p.users, userId) }));
  }, []);

  const logout = useCallback(() => setDb((p) => ({ ...p, sessionId: null })), []);

  /* ---------- users ---------- */
  const createStudent = useCallback(
    (data: { fullName: string; displayName: string; groupId: string; cefr: User["cefr"]; consent: boolean }) => {
      if (!data.consent) return { ok: false, error: "Обязательно согласие законного представителя" };
      let result: { ok: boolean; error?: string } = { ok: true };
      setDb((p) => {
        const nameTaken = p.users.some((u) => u.displayName.toLowerCase() === data.displayName.trim().toLowerCase());
        if (nameTaken) {
          result = { ok: false, error: "displayName уже занят — сверстники видят только его" };
          return p;
        }
        const nu: User = {
          id: uid("s"),
          role: "STUDENT",
          fullName: data.fullName.trim(),
          displayName: data.displayName.trim(),
          hue: Math.floor(Math.random() * 360),
          groupId: data.groupId,
          cefr: data.cefr,
          guardianConsent: true,
          lastActiveAt: now(),
          createdAt: now(),
        };
        return {
          ...p,
          users: [...p.users, nu],
          safetyLog: [
            ...p.safetyLog,
            { id: uid("sl"), actorId: meId, action: "CREATE_USER", target: nu.fullName, reason: "Создан аккаунт ученика, согласие законного представителя получено", at: now() },
          ],
        };
      });
      return result;
    },
    [meId],
  );

  /* ---------- content ---------- */
  const submitTask = useCallback(
    (unitId: string, task: Task, score: number) => {
      const earned = Math.max(1, Math.round((task.points * score) / 100));
      setDb((p) => ({
        ...p,
        users: touch(p.users, meId),
        taskResults: [...p.taskResults, { id: uid("r"), userId: meId, unitId, taskId: task.id, score, at: now() }],
        ledger: [...p.ledger, { id: uid("l"), userId: meId, points: earned, reason: `Задание «${task.title}» · ${score}%`, at: now() }],
      }));
      return earned;
    },
    [meId],
  );

  /* ---------- social ---------- */
  const saveDoc = useCallback(
    (text: string, restoredFrom?: string) => {
      const gid = me?.groupId;
      if (!gid || !text.trim()) return;
      setDb((p) => ({
        ...p,
        users: touch(p.users, meId),
        docRevisions: [...p.docRevisions, { id: uid("d"), groupId: gid, authorId: meId, text: text.trim(), at: now() }],
        ledger: [...p.ledger, { id: uid("l"), userId: meId, points: 3, reason: restoredFrom ? `Общее письмо: восстановлена версия ${restoredFrom}` : "Общее письмо: новая редакция", at: now() }],
      }));
    },
    [me?.groupId, meId],
  );

  const submitPeerText = useCallback(
    (title: string, text: string) => {
      const hits = filterText(`${title} ${text}`, db.stopwords);
      if (hits.length) {
        setDb((p) => ({
          ...p,
          safetyLog: [...p.safetyLog, { id: uid("sl"), actorId: "system", action: "BLOCK_TEXT", target: `текст «${title}»`, reason: `Стоп-слова: ${hits.map((h) => `«${h}»`).join(", ")}`, at: now() }],
        }));
        return { ok: false, hits };
      }
      const gid = me?.groupId;
      if (!gid) return { ok: false, hits: [] };
      setDb((p) => ({
        ...p,
        users: touch(p.users, meId),
        peerTexts: [{ id: uid("p"), groupId: gid, authorId: meId, title: title.trim(), text: text.trim(), reviews: [], at: now() }, ...p.peerTexts],
        ledger: [...p.ledger, { id: uid("l"), userId: meId, points: 5, reason: "Автор текста для peer-review", at: now() }],
      }));
      return { ok: true, hits: [] };
    },
    [db.stopwords, me?.groupId, meId],
  );

  const giveReview = useCallback(
    (textId: string, scores: ReviewScore[], comment: string) => {
      const hits = filterText(comment, db.stopwords);
      if (hits.length) {
        setDb((p) => ({
          ...p,
          safetyLog: [...p.safetyLog, { id: uid("sl"), actorId: "system", action: "BLOCK_TEXT", target: "комментарий peer-review", reason: `Стоп-слова: ${hits.map((h) => `«${h}»`).join(", ")}`, at: now() }],
        }));
        return { ok: false, hits };
      }
      setDb((p) => ({
        ...p,
        users: touch(p.users, meId),
        peerTexts: p.peerTexts.map((t) => (t.id === textId ? { ...t, reviews: [...t.reviews, { reviewerId: meId, scores, comment: comment.trim(), at: now() }] } : t)),
        ledger: [...p.ledger, { id: uid("l"), userId: meId, points: 5, reason: "Peer-review: разбор текста партнёра", at: now() }],
      }));
      return { ok: true, hits: [] };
    },
    [db.stopwords, meId],
  );

  const sendMessage = useCallback(
    (text: string) => {
      const gid = me?.groupId;
      if (!gid || !text.trim()) return { hidden: false, hits: [] as string[] };
      const hits = filterText(text, db.stopwords);
      const msgId = uid("m");
      const hidden = hits.length > 0;
      setDb((p) => ({
        ...p,
        users: touch(p.users, meId),
        messages: [...p.messages, { id: msgId, groupId: gid, authorId: meId, text: text.trim(), at: now(), hidden, autoHidden: hidden }],
        queue: hidden ? [...p.queue, { id: uid("q"), messageId: msgId, reason: `Стоп-слово: ${hits.map((h) => `«${h}»`).join(", ")}`, status: "pending" as const, at: now() }] : p.queue,
        safetyLog: hidden
          ? [...p.safetyLog, { id: uid("sl"), actorId: "system", action: "AUTO_HIDE", target: "сообщение в чате группы", reason: `Сработал фильтр стоп-слов (${hits.map((h) => `«${h}»`).join(", ")})`, at: now() }]
          : p.safetyLog,
      }));
      return { hidden, hits };
    },
    [db.stopwords, me?.groupId, meId],
  );

  const peerReply = useCallback(
    (excludeId?: string) => {
      const gid = me?.groupId;
      if (!gid) return;
      const peers = db.users.filter((u) => u.role === "STUDENT" && u.groupId === gid && u.id !== (excludeId ?? meId));
      if (!peers.length) return;
      const author = peers[Math.floor(Math.random() * peers.length)];
      const text = CANNED_REPLIES[Math.floor(Math.random() * CANNED_REPLIES.length)];
      setDb((p) => ({
        ...p,
        users: touch(p.users, author.id),
        messages: [...p.messages, { id: uid("m"), groupId: gid, authorId: author.id, text, at: now(), hidden: false, autoHidden: false }],
      }));
    },
    [db.users, me?.groupId, meId],
  );

  /* ---------- moderation ---------- */
  const moderate = useCallback(
    (queueId: string, decision: "approved" | "removed") => {
      setDb((p) => {
        const item = p.queue.find((q) => q.id === queueId);
        if (!item) return p;
        const msg = p.messages.find((m) => m.id === item.messageId);
        return {
          ...p,
          queue: p.queue.map((q) => (q.id === queueId ? { ...q, status: decision } : q)),
          messages: decision === "approved" ? p.messages.map((m) => (m.id === item.messageId ? { ...m, hidden: false } : m)) : p.messages,
          safetyLog: [
            ...p.safetyLog,
            {
              id: uid("sl"),
              actorId: meId,
              action: decision === "approved" ? "APPROVE_MESSAGE" : "REMOVE_MESSAGE",
              target: msg ? `сообщение ${msg.authorId}` : "сообщение",
              reason: decision === "approved" ? "Модератор одобрил скрытое сообщение" : "Сообщение удалено модератором (скрыто навсегда)",
              at: now(),
            },
          ],
        };
      });
    },
    [meId],
  );

  /* ---------- reflection ---------- */
  const writeReflection = useCallback(
    (type: ReflectionType, text: string) => {
      if (!canWriteReflection(db, meId, type)) return { ok: false };
      setDb((p) => ({
        ...p,
        users: touch(p.users, meId),
        reflections: [...p.reflections, { id: uid("rf"), userId: meId, type, text: text.trim(), at: now() }],
        ledger: [...p.ledger, { id: uid("l"), userId: meId, points: 5, reason: "Дневник прогресса: запись дня", at: now() }],
      }));
      return { ok: true };
    },
    [db, meId],
  );

  const setChecklist = useCallback(
    (itemId: string, value: number) => {
      setDb((p) => {
        const existing = p.checklists.find((c) => c.userId === meId);
        const items = { ...(existing?.items ?? {}), [itemId]: value };
        return {
          ...p,
          checklists: existing ? p.checklists.map((c) => (c.userId === meId ? { ...c, items, updatedAt: now() } : c)) : [...p.checklists, { userId: meId, items, updatedAt: now() }],
        };
      });
    },
    [meId],
  );

  /* ---------- mechanics: квесты, тандемы, правила ---------- */
  const takeRole = useCallback(
    (questId: string, roleName: string) => {
      setDb((p) => ({
        ...p,
        quests: p.quests.map((q) =>
          q.id === questId ? { ...q, roles: q.roles.map((r) => (r.name === roleName && !r.takenBy ? { ...r, takenBy: meId } : r)) } : q,
        ),
      }));
    },
    [meId],
  );

  const completeRole = useCallback(
    (questId: string, roleName: string) => {
      setDb((p) => {
        const quest = p.quests.find((q) => q.id === questId) as Quest | undefined;
        if (!quest) return p;
        const roles = quest.roles.map((r) => (r.name === roleName ? { ...r, done: true } : r));
        const allDone = roles.every((r) => r.done);
        const contributions = [...new Set([...quest.contributions, meId])];
        const bonusLedger = allDone
          ? contributions.flatMap((uidv) => [{ id: uid("l"), userId: uidv, points: quest.bonus, reason: `Групповой квест «${quest.title}»: командный бонус`, at: now() }])
          : [];
        return {
          ...p,
          users: touch(p.users, meId),
          quests: p.quests.map((q) => (q.id === questId ? { ...q, roles, status: allDone ? ("done" as const) : q.status, contributions } : q)),
          ledger: [
            ...p.ledger,
            { id: uid("l"), userId: meId, points: 10, reason: `Квест «${quest.title}»: роль «${roleName}» выполнена`, at: now() },
            ...bonusLedger,
          ],
        };
      });
    },
    [meId],
  );

  const createQuest = useCallback((groupId: string, title: string, description: string) => {
    setDb((p) => ({
      ...p,
      quests: [
        ...p.quests,
        {
          id: uid("q"),
          groupId,
          title: title.trim(),
          description: description.trim() || "Групповое задание: распределите роли и выполните квест вместе.",
          roles: ["Ведущий", "Исследователь", "Спикер", "Оформитель"].map((name) => ({ name, takenBy: null, done: false })),
          bonus: 25,
          status: "open" as const,
          contributions: [],
        },
      ],
    }));
  }, []);

  const remixTandems = useCallback(
    (groupId: string) => {
      setDb((p) => {
        const pairs = matchTandems(p, groupId);
        const gname = p.groups.find((g) => g.id === groupId)?.name ?? groupId;
        return {
          ...p,
          tandems: [...p.tandems.filter((t) => t.groupId !== groupId), ...pairs.map((pr) => ({ id: uid("t"), groupId, strongId: pr.strong.id, weakId: pr.weak.id, createdAt: now() }))],
          safetyLog: [...p.safetyLog, { id: uid("sl"), actorId: meId, action: "REMIX_TANDEMS", target: `группа ${gname}`, reason: "Перераспределение пар «сильный + слабый» по ZPD", at: now() }],
        };
      });
    },
    [meId],
  );

  const saveBadgeRule = useCallback(
    (ruleId: string, threshold: number) => {
      setDb((p) => ({ ...p, badgeRules: p.badgeRules.map((r) => (r.id === ruleId ? { ...r, threshold: Math.max(1, threshold) } : r)) }));
    },
    [],
  );

  const addStopword = useCallback(
    (word: string) => {
      const w = word.trim().toLowerCase();
      if (!w) return;
      setDb((p) =>
        p.stopwords.includes(w)
          ? p
          : {
              ...p,
              stopwords: [...p.stopwords, w],
              safetyLog: [...p.safetyLog, { id: uid("sl"), actorId: meId, action: "CONFIG_STOPWORDS", target: `слово «${w}»`, reason: "Добавлено в словарь модерации", at: now() }],
            },
      );
    },
    [meId],
  );

  const removeStopword = useCallback(
    (word: string) => {
      setDb((p) => ({
        ...p,
        stopwords: p.stopwords.filter((w) => w !== word),
        safetyLog: [...p.safetyLog, { id: uid("sl"), actorId: meId, action: "CONFIG_STOPWORDS", target: `слово «${word}»`, reason: "Удалено из словаря модерации", at: now() }],
      }));
    },
    [meId],
  );

  const resetDemo = useCallback(() => {
    localStorage.removeItem(LS_KEY);
    setDb(buildSeed());
  }, []);

  const value: AppCtx = {
    db, me, toasts, toast, login, logout, createStudent, submitTask, saveDoc, submitPeerText,
    giveReview, sendMessage, peerReply, moderate, writeReflection, setChecklist, takeRole,
    completeRole, createQuest, remixTandems, saveBadgeRule, addStopword, removeStopword, resetDemo,
  };

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppCtx {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useApp вне AppProvider");
  return ctx;
}

export { sameDay };
