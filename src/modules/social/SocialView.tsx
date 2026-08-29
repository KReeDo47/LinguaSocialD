import { useEffect, useRef, useState } from "react";
import { useApp } from "../../lib/store";
import { canViewFullName, clockTime, isMentor, lastDocRevision, levelFromPoints, pointsOf, questProgress, reviewAverage, timeAgo, visibleName } from "../../lib/logic";
import { Avatar, Button, Chip, EmptyState, Icon, INPUT_CLS, Modal, Reveal, SectionTitle, Tabs } from "../../components/ui";
import type { PeerText } from "../../lib/types";

const CRITERIA = ["Идея", "Словарь", "Грамматика", "Аккуратность"];

export function SocialView() {
  const { db, me } = useApp();
  const [tab, setTab] = useState("tandems");
  const [groupId, setGroupId] = useState(me?.groupId ?? "g1");
  const gid = me?.role === "STUDENT" ? me.groupId ?? "g1" : groupId;
  const group = db.groups.find((g) => g.id === gid);
  const pendingCount = db.queue.filter((q) => q.status === "pending").length;

  if (!me) return null;

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Tabs
          tabs={[
            { id: "tandems", label: "Тандемы", icon: "users" },
            { id: "quests", label: "Квесты", icon: "flag" },
            { id: "doc", label: "Общий текст", icon: "doc" },
            { id: "review", label: "Peer-review", icon: "pen" },
            { id: "chat", label: "Чат группы", icon: "chat", badge: pendingCount && canViewFullName(me.role) ? pendingCount : undefined },
          ]}
          active={tab}
          onChange={setTab}
        />
        {me.role !== "STUDENT" && (
          <div className="flex gap-1.5">
            {db.groups.map((g) => (
              <button key={g.id} onClick={() => setGroupId(g.id)} className={`cursor-pointer rounded-lg border-2 px-3 py-1.5 text-[13px] font-bold transition ${gid === g.id ? "border-pine bg-pine-soft text-pine-deep" : "border-line bg-card text-ink-2 hover:border-ink-3/40"}`}>
                {g.name}
              </button>
            ))}
          </div>
        )}
      </div>

      <p className="mb-5 flex items-center gap-2 text-[12.5px] text-ink-2">
        <Icon name="shield" size={14} className="shrink-0 text-pine" />
        Всё общение — <b>только внутри группы {group?.name}</b>. Личные сообщения между произвольными пользователями отключены архитектурно.
      </p>

      {tab === "tandems" && <TandemsTab gid={gid} />}
      {tab === "quests" && <QuestsTab gid={gid} />}
      {tab === "doc" && <DocTab gid={gid} />}
      {tab === "review" && <ReviewTab gid={gid} />}
      {tab === "chat" && <ChatTab gid={gid} />}
    </div>
  );
}

/* ================= тандемы ================= */
function TandemsTab({ gid }: { gid: string }) {
  const { db, me, remixTandems, toast } = useApp();
  const tandems = db.tandems.filter((t) => t.groupId === gid);
  if (!me) return null;
  return (
    <div>
      <SectionTitle
        kicker="кооперация · зона ближайшего развития"
        title="Языковые тандемы"
        right={me.role !== "STUDENT" && (
          <Button variant="soft" size="sm" onClick={() => { remixTandems(gid); toast("Пары пересобраны по актуальным баллам"); }}>
            <Icon name="refresh" size={14} /> Пересобрать пары
          </Button>
        )}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        {tandems.map((t, i) => {
          const strong = db.users.find((u) => u.id === t.strongId);
          const weak = db.users.find((u) => u.id === t.weakId);
          if (!strong || !weak) return null;
          const sMentor = isMentor(db, strong.id);
          const gap = pointsOf(db, strong.id) - pointsOf(db, weak.id);
          return (
            <Reveal key={t.id} delay={i * 60}>
              <div className="card-hover rounded-xl border border-line bg-card p-4">
                <div className="flex items-center gap-3">
                  <Avatar user={strong} size={46} mentor={sMentor} />
                  <div className="min-w-0 flex-1 leading-tight">
                    <p className="truncate text-[14px] font-bold text-ink">{visibleName(me.role, strong)}</p>
                    <p className="text-[11.5px] text-ink-3">{levelFromPoints(pointsOf(db, strong.id)).short} · {pointsOf(db, strong.id)} б.</p>
                  </div>
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-amber-soft text-[#8a5a10]"><Icon name="arrowRight" size={15} /></span>
                  <Avatar user={weak} size={46} />
                  <div className="min-w-0 flex-1 leading-tight text-right">
                    <p className="truncate text-[14px] font-bold text-ink">{visibleName(me.role, weak)}</p>
                    <p className="text-[11.5px] text-ink-3">{levelFromPoints(pointsOf(db, weak.id)).short} · {pointsOf(db, weak.id)} б.</p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <Chip tone="green"><Icon name="target" size={11} /> ZPD-разрыв: {gap} б.</Chip>
                  {sMentor && <Chip tone="amber"><Icon name="crown" size={11} /> наставник</Chip>}
                  <Chip tone="ink">пара от {timeAgo(t.createdAt)}</Chip>
                </div>
              </div>
            </Reveal>
          );
        })}
      </div>
      <p className="mt-4 text-[12.5px] leading-relaxed text-ink-2">
        Пары «сильный + слабый» собираются автоматически по разрыву баллов: объясняя материал
        партнёру, сильный ученик закрепляет его сам, а слабый получает помощь «на своей территории» —
        в зоне ближайшего развития по Выготскому.
      </p>
    </div>
  );
}

/* ================= квесты ================= */
function QuestsTab({ gid }: { gid: string }) {
  const { db, me, takeRole, completeRole, createQuest, toast } = useApp();
  const [creating, setCreating] = useState(false);
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  if (!me) return null;
  const quests = db.quests.filter((q) => q.groupId === gid);

  return (
    <div>
      <SectionTitle kicker="групповая работа · роли" title="Групповые квесты" right={<Chip tone="amber"><Icon name="trophy" size={11} /> бонус делится на команду</Chip>} />
      <div className="grid gap-4 lg:grid-cols-2">
        {quests.map((q, i) => {
          const prog = questProgress(q);
          return (
            <Reveal key={q.id} delay={i * 70}>
              <div className={`card-hover flex h-full flex-col rounded-xl border-2 bg-card p-5 ${q.status === "done" ? "border-pine" : "border-line"}`}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-display text-[15.5px] font-bold text-ink">{q.title}</h3>
                    <p className="mt-1 text-[12.5px] leading-relaxed text-ink-2">{q.description}</p>
                  </div>
                  {q.status === "done" ? (
                    <Chip tone="green"><Icon name="check" size={12} /> выполнен</Chip>
                  ) : (
                    <Chip tone="amber">+{q.bonus} б. команде</Chip>
                  )}
                </div>
                <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-paper-2">
                  <div className="anim-bar h-full rounded-full bg-pine" style={{ width: `${prog}%` }} />
                </div>
                <div className="mt-4 flex flex-1 flex-col gap-2">
                  {q.roles.map((r) => {
                    const holder = db.users.find((u) => u.id === r.takenBy);
                    const mine = r.takenBy === me.id;
                    return (
                      <div key={r.name} className={`flex items-center gap-2.5 rounded-lg border px-3 py-2 ${r.done ? "border-pine/30 bg-pine-soft/50" : mine ? "border-amber/50 bg-amber-soft/40" : "border-line bg-paper"}`}>
                        <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-[11px] font-black ${r.done ? "bg-pine text-white" : "bg-paper-2 text-ink-3"}`}>
                          {r.done ? <Icon name="check" size={12} strokeWidth={3} /> : "•"}
                        </span>
                        <div className="min-w-0 flex-1 leading-tight">
                          <p className="text-[13px] font-bold text-ink">{r.name}</p>
                          <p className="truncate text-[11.5px] text-ink-3">{holder ? visibleName(me.role, holder) : "роль свободна"}</p>
                        </div>
                        {me.role === "STUDENT" && q.status === "open" && !r.takenBy && (
                          <Button size="sm" variant="soft" onClick={() => { takeRole(q.id, r.name); toast(`Роль «${r.name}» ваша!`); }}>Взять</Button>
                        )}
                        {me.role === "STUDENT" && mine && !r.done && (
                          <Button size="sm" onClick={() => { completeRole(q.id, r.name); toast("Роль выполнена: +10 баллов"); }}>Сделано</Button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </Reveal>
          );
        })}
        {me.role !== "STUDENT" && (
          <Reveal delay={quests.length * 70}>
            <button onClick={() => setCreating(true)} className="grid h-full min-h-[180px] w-full cursor-pointer place-items-center rounded-xl border-2 border-dashed border-line bg-paper-2/40 text-ink-3 transition hover:border-pine hover:text-pine">
              <span className="flex flex-col items-center gap-2 text-[13px] font-bold">
                <Icon name="plus" size={22} /> Новый квест для группы
              </span>
            </button>
          </Reveal>
        )}
      </div>
      {creating && (
        <div className="mt-4 rounded-xl border border-line bg-card p-5 anim-fade-up">
          <p className="font-display text-[14px] font-bold text-ink">Новый квест · {db.groups.find((g) => g.id === gid)?.name}</p>
          <input className={`${INPUT_CLS} mt-3`} placeholder="Название, например «Интервью со звездой»" value={title} onChange={(e) => setTitle(e.target.value)} />
          <textarea className={`${INPUT_CLS} mt-2`} rows={2} placeholder="Описание задания…" value={desc} onChange={(e) => setDesc(e.target.value)} />
          <div className="mt-3 flex gap-2">
            <Button onClick={() => {
              if (!title.trim()) return toast("Укажите название квеста", "warn");
              createQuest(gid, title, desc);
              setCreating(false); setTitle(""); setDesc("");
              toast("Квест создан: роли — Ведущий, Исследователь, Спикер, Оформитель");
            }}><Icon name="flag" size={14} /> Создать</Button>
            <Button variant="ghost" onClick={() => setCreating(false)}>Отмена</Button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ================= общий текст ================= */
function DocTab({ gid }: { gid: string }) {
  const { db, me, saveDoc, toast } = useApp();
  const latest = lastDocRevision(db, gid);
  const [text, setText] = useState(latest?.text ?? "");
  const [dirty, setDirty] = useState(false);
  const revs = db.docRevisions.filter((r) => r.groupId === gid).slice().reverse();
  if (!me) return null;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <Reveal>
        <div className="rounded-xl border border-line bg-card p-5">
          <SectionTitle kicker="совместное редактирование" title="Письмо партнёрской школе" right={<Chip tone="sky">{revs.length} версий</Chip>} />
          <p className="-mt-2 mb-3 text-[12.5px] text-ink-2">Один текст на всю группу. Каждое сохранение — новая ревизия с автором и временем; любую версию можно вернуть.</p>
          <textarea className={INPUT_CLS} rows={9} value={text} onChange={(e) => { setText(e.target.value); setDirty(true); }} placeholder="Dear friends…" />
          <div className="mt-3 flex items-center justify-between gap-2">
            <p className="text-[12px] text-ink-3">{text.length} символов · черновик у вас</p>
            <Button disabled={!dirty || !text.trim()} onClick={() => { saveDoc(text); setDirty(false); toast("Версия сохранена: +3 балла"); }}>
              <Icon name="doc" size={14} /> Сохранить версию
            </Button>
          </div>
        </div>
      </Reveal>
      <Reveal delay={80}>
        <div>
          <p className="mb-2.5 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-3"><Icon name="history" size={13} /> История ревизий</p>
          <div className="flex flex-col gap-2.5">
            {revs.map((r, i) => {
              const author = db.users.find((u) => u.id === r.authorId);
              return (
                <div key={r.id} className={`rounded-xl border p-3.5 transition ${i === 0 ? "border-pine/40 bg-pine-soft/40" : "border-line bg-card"}`}>
                  <div className="flex items-center gap-2">
                    {author && <Avatar user={author} size={26} />}
                    <p className="min-w-0 flex-1 truncate text-[12.5px] font-bold text-ink">{author ? visibleName(me.role, author) : "—"}</p>
                    {i === 0 && <Chip tone="green">текущая</Chip>}
                  </div>
                  <p className="mt-2 line-clamp-2 text-[12px] leading-relaxed text-ink-2">{r.text}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-[11px] text-ink-3">{timeAgo(r.at)} · {r.text.length} симв.</span>
                    {i !== 0 && (
                      <Button size="sm" variant="ghost" onClick={() => { setText(r.text); setDirty(true); toast("Версия загружена в редактор — сохраните, чтобы закрепить", "warn"); }}>
                        <Icon name="history" size={12} /> Вернуть
                      </Button>
                    )}
                  </div>
                </div>
              );
            })}
            {revs.length === 0 && <EmptyState icon="doc" title="Версий пока нет" text="Начните письмо — первая ревизия появится здесь." />}
          </div>
        </div>
      </Reveal>
    </div>
  );
}

/* ================= peer-review ================= */
function ReviewTab({ gid }: { gid: string }) {
  const { db, me, giveReview, submitPeerText, toast } = useApp();
  const [selId, setSelId] = useState<string | null>(null);
  const [scores, setScores] = useState<number[]>([0, 0, 0, 0]);
  const [comment, setComment] = useState("");
  const [composing, setComposing] = useState(false);
  const [nt, setNt] = useState({ title: "", text: "" });
  if (!me) return null;

  const texts = db.peerTexts.filter((t) => t.groupId === gid);
  const sel: PeerText | undefined = texts.find((t) => t.id === selId) ?? texts[0];
  const myReviewDone = sel?.reviews.some((r) => r.reviewerId === me.id) ?? false;
  const isAuthor = sel?.authorId === me.id;

  const submit = () => {
    if (!sel) return;
    if (scores.every((s) => s === 0)) return toast("Оцените хотя бы один критерий", "warn");
    const res = giveReview(sel.id, CRITERIA.map((c, i) => ({ criteria: c, value: scores[i] })), comment);
    if (!res.ok) return toast(`Комментарий скрыт фильтром: ${res.hits.map((h) => `«${h}»`).join(", ")}`, "err");
    setScores([0, 0, 0, 0]);
    setComment("");
    toast("Разбор отправлен: +5 баллов автору и вам");
  };

  return (
    <div>
      <SectionTitle
        kicker="взаимооценивание по рубрике"
        title="Peer-review"
        right={<Button size="sm" variant="soft" onClick={() => setComposing(true)}><Icon name="plus" size={13} /> Мой текст</Button>}
      />
      <div className="grid gap-4 lg:grid-cols-[280px_1fr]">
        <div className="flex flex-col gap-2">
          {texts.map((t) => {
            const author = db.users.find((u) => u.id === t.authorId);
            const avg = reviewAverage(t);
            const active = sel?.id === t.id;
            return (
              <button key={t.id} onClick={() => setSelId(t.id)} className={`cursor-pointer rounded-xl border-2 p-3.5 text-left transition ${active ? "border-pine bg-pine-soft/40" : "border-line bg-card hover:border-ink-3/40"}`}>
                <p className="text-[13.5px] font-bold text-ink">{t.title}</p>
                <p className="mt-0.5 text-[11.5px] text-ink-3">{author ? visibleName(me.role, author) : "—"} · {t.reviews.length} разборов</p>
                <div className="mt-1.5 flex gap-1.5">
                  {avg !== null ? <Chip tone="green">★ {avg.toFixed(1)}</Chip> : <Chip tone="amber">ждёт разборов</Chip>}
                  {t.authorId === me.id && <Chip tone="sky">ваш</Chip>}
                </div>
              </button>
            );
          })}
          {texts.length === 0 && <EmptyState icon="pen" title="Текстов нет" text="Отправьте первый текст на разбор." />}
        </div>

        {sel && (
          <div className="rounded-xl border border-line bg-card p-5">
            <div className="flex items-center gap-2.5">
              <Avatar user={db.users.find((u) => u.id === sel.authorId) ?? { displayName: "?", hue: 0 }} size={34} />
              <div className="leading-tight">
                <p className="text-[14px] font-bold text-ink">{sel.title}</p>
                <p className="text-[11.5px] text-ink-3">{visibleName(me.role, db.users.find((u) => u.id === sel.authorId) ?? { displayName: "—", fullName: "", hue: 0, role: "STUDENT" } as never)} · {timeAgo(sel.at)}</p>
              </div>
            </div>
            <p className="mt-3 whitespace-pre-line rounded-xl border border-line bg-paper px-4 py-3 text-[14px] leading-relaxed text-ink">{sel.text}</p>

            <div className="mt-4">
              <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-3">Разборы ({sel.reviews.length})</p>
              {sel.reviews.map((r, i) => {
                const rev = db.users.find((u) => u.id === r.reviewerId);
                return (
                  <div key={i} className="mb-2 rounded-lg border border-line bg-paper px-3.5 py-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[12.5px] font-bold text-ink">{rev ? visibleName(me.role, rev) : "—"}</p>
                      <div className="flex gap-1">{r.scores.map((s) => <Chip key={s.criteria} tone={s.value >= 2 ? "green" : "amber"}>{s.criteria}: {s.value}</Chip>)}</div>
                    </div>
                    {r.comment && <p className="mt-1.5 text-[12.5px] text-ink-2">{r.comment}</p>}
                  </div>
                );
              })}
              {sel.reviews.length === 0 && <p className="text-[12.5px] text-ink-3">Пока ни одного разбора — будьте первым, это +5 баллов.</p>}
            </div>

            {!isAuthor && !myReviewDone && me.role === "STUDENT" && (
              <div className="mt-4 rounded-xl border border-line bg-paper p-4">
                <p className="mb-2.5 text-[12px] font-bold text-ink">Ваш разбор по рубрике (0–3)</p>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {CRITERIA.map((c, i) => (
                    <div key={c} className="flex items-center justify-between gap-2 rounded-lg border border-line bg-card px-3 py-2">
                      <span className="text-[12.5px] font-semibold text-ink-2">{c}</span>
                      <div className="flex gap-1">
                        {[0, 1, 2, 3].map((v) => (
                          <button key={v} onClick={() => setScores((s) => s.map((x, j) => (j === i ? v : x)))} className={`h-7 w-7 cursor-pointer rounded-md text-[12px] font-bold transition ${scores[i] === v ? "bg-pine text-white" : "bg-paper-2 text-ink-3 hover:bg-line"}`}>{v}</button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
                <textarea className={`${INPUT_CLS} mt-3`} rows={2} placeholder="Добрый и конкретный комментарий: что получилось, что усилить…" value={comment} onChange={(e) => setComment(e.target.value)} />
                <div className="mt-2.5 flex justify-end"><Button onClick={submit}><Icon name="send" size={14} /> Отправить разбор</Button></div>
              </div>
            )}
            {isAuthor && <p className="mt-3 text-[12px] font-semibold text-ink-3">Это ваш текст — разборы появятся от партнёров по группе.</p>}
            {myReviewDone && !isAuthor && <p className="mt-3 flex items-center gap-1.5 text-[12.5px] font-bold text-pine"><Icon name="check" size={14} /> Вы уже разобрали этот текст</p>}
          </div>
        )}
      </div>

      <Modal open={composing} onClose={() => setComposing(false)} title="Текст на peer-review">
        <input className={INPUT_CLS} placeholder="Название, например «My weekend»" value={nt.title} onChange={(e) => setNt({ ...nt, title: e.target.value })} />
        <textarea className={`${INPUT_CLS} mt-2`} rows={5} placeholder="Текст на английском (5–10 предложений)…" value={nt.text} onChange={(e) => setNt({ ...nt, text: e.target.value })} />
        <div className="mt-3 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setComposing(false)}>Отмена</Button>
          <Button onClick={() => {
            if (!nt.title.trim() || !nt.text.trim()) return toast("Заполните название и текст", "warn");
            const res = submitPeerText(nt.title, nt.text);
            if (!res.ok) return toast(`Текст не прошёл фильтр: ${res.hits.map((h) => `«${h}»`).join(", ")}`, "err");
            setComposing(false); setNt({ title: "", text: "" });
            toast("Текст отправлен группе: +5 баллов");
          }}><Icon name="send" size={14} /> Отправить</Button>
        </div>
      </Modal>
    </div>
  );
}

/* ================= чат группы ================= */
function ChatTab({ gid }: { gid: string }) {
  const { db, me, sendMessage, peerReply } = useApp();
  const [text, setText] = useState("");
  const boxRef = useRef<HTMLDivElement>(null);
  const group = db.groups.find((g) => g.id === gid);
  const msgs = db.messages.filter((m) => m.groupId === gid);

  useEffect(() => {
    boxRef.current?.scrollTo({ top: boxRef.current.scrollHeight, behavior: "smooth" });
  }, [msgs.length]);

  if (!me) return null;

  const send = () => {
    if (!text.trim()) return;
    const res = sendMessage(text);
    setText("");
    if (res.hidden) return;
    window.setTimeout(() => peerReply(me.id), 1600);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_260px]">
      <div className="flex h-[560px] flex-col overflow-hidden rounded-xl border border-line bg-card">
        <div className="flex items-center gap-2.5 border-b border-line bg-night px-4 py-3 text-paper">
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-pine"><Icon name="chat" size={15} /></span>
          <div className="leading-tight">
            <p className="text-[13.5px] font-bold">{group?.name} · учебный канал</p>
            <p className="text-[11px] text-paper/50">закрытый · только участники группы · без личных сообщений</p>
          </div>
          <span className="ml-auto flex items-center gap-1.5 text-[11px] font-semibold text-paper/60"><span className="h-1.5 w-1.5 rounded-full bg-pine blink-dot" /> фильтр активен</span>
        </div>
        <div ref={boxRef} className="flex-1 overflow-y-auto bg-paper-2/50 p-4">
          <div className="flex flex-col gap-3">
            {msgs.map((m) => {
              const author = db.users.find((u) => u.id === m.authorId);
              const mine = m.authorId === me.id;
              const seesIt = !m.hidden || canViewFullName(me.role) || mine;
              if (!seesIt) return null;
              return (
                <div key={m.id} className={`anim-fade-up flex gap-2.5 ${mine ? "flex-row-reverse" : ""}`}>
                  {author && <Avatar user={author} size={30} className="mt-0.5" />}
                  <div className={`max-w-[78%] ${mine ? "items-end text-right" : ""}`}>
                    <p className={`mb-0.5 text-[11px] font-semibold text-ink-3 ${mine ? "pr-1" : "pl-1"}`}>
                      {author ? visibleName(me.role, author) : "—"} · {clockTime(m.at)}
                    </p>
                    <div className={`inline-block rounded-2xl px-3.5 py-2 text-left text-[13.5px] leading-relaxed ${mine ? "rounded-tr-md bg-pine text-white" : "rounded-tl-md border border-line bg-card text-ink"} ${m.hidden ? "opacity-70" : ""}`}>
                      <span className={m.hidden ? "blur-[3px] select-none" : ""}>{m.text}</span>
                      {m.hidden && (
                        <span className={`mt-1.5 flex items-center gap-1 text-[11px] font-bold ${mine ? "text-amber-soft" : "text-[#8a5a10]"}`}>
                          <Icon name="shield" size={11} className={mine ? "text-amber" : "text-amber"} /> скрыто фильтром{mine ? " — ждёт решения учителя" : " (модерация)"}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="border-t border-line p-3">
          {me.role === "STUDENT" ? (
            <div className="flex gap-2">
              <input className={INPUT_CLS} placeholder={`Написать в ${group?.name}…`} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} />
              <Button onClick={send} aria-label="Отправить"><Icon name="send" size={16} /></Button>
            </div>
          ) : (
            <p className="flex items-center justify-center gap-2 py-1.5 text-[12.5px] font-semibold text-ink-3"><Icon name="eye" size={14} /> Режим наблюдателя: учителя читают канал и разбирают очередь модерации</p>
          )}
        </div>
      </div>
      <div className="flex flex-col gap-3">
        <div className="rounded-xl border border-line bg-card p-4">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-3"><Icon name="users" size={13} /> Участники · {db.users.filter((u) => u.groupId === gid).length}</p>
          <div className="mt-2.5 flex flex-col gap-2">
            {db.users.filter((u) => u.groupId === gid).map((u) => (
              <div key={u.id} className="flex items-center gap-2">
                <Avatar user={u} size={26} mentor={isMentor(db, u.id)} />
                <span className="truncate text-[12.5px] font-semibold text-ink">{visibleName(me.role, u)}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-xl border border-amber/40 bg-amber-soft/50 p-4 text-[12px] leading-relaxed text-[#7a4d0d]">
          <p className="mb-1 flex items-center gap-1.5 font-bold"><Icon name="alert" size={13} /> Как работает автоскрытие</p>
          Сообщение со стоп-словом не доходит до группы: автор видит пометку «скрыто», запись попадает
          в очередь модерации и в append-only SafetyLog.
        </div>
      </div>
    </div>
  );
}
