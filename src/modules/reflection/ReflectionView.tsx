import { useState } from "react";
import { useApp } from "../../lib/store";
import { canWriteReflection, inactiveStudents, isMentor, levelFromPoints, now, pointsOf, sameDay, visibleName, weekPoints } from "../../lib/logic";
import { Avatar, Button, Chip, Icon, INPUT_CLS, Reveal, SectionTitle } from "../../components/ui";
import type { IconName } from "../../components/ui";
import type { ReflectionType } from "../../lib/types";

const PROMPTS: { type: ReflectionType; title: string; icon: IconName; text: string; tone: string }[] = [
  { type: "learned", title: "Что я сегодня узнал(а)?", icon: "sparkle", text: "Новые слова, конструкции, открытия в заданиях или квесте.", tone: "bg-pine-soft text-pine-deep" },
  { type: "hard", title: "Что было сложным?", icon: "target", text: "Честно: что не получилось и где застряли. Это нормально.", tone: "bg-amber-soft text-[#8a5a10]" },
  { type: "improve", title: "Что я улучшу завтра?", icon: "arrowRight", text: "Один конкретный шаг: повторить, спросить, потренировать.", tone: "bg-sky-soft text-[#275d7e]" },
];

/* ================= дневник ученика ================= */
function DiaryBlock({ userId }: { userId: string }) {
  const { db, writeReflection, toast } = useApp();
  const [drafts, setDrafts] = useState<Record<string, string>>({ learned: "", hard: "", improve: "" });
  const [err, setErr] = useState("");

  return (
    <div className="grid gap-3.5 md:grid-cols-3">
      {PROMPTS.map((p, i) => {
        const todayEntry = db.reflections.find((r) => r.userId === userId && r.type === p.type && sameDay(r.at, now()));
        return (
          <Reveal key={p.type} delay={i * 70}>
            <div className="flex h-full flex-col rounded-xl border border-line bg-card p-4">
              <span className={`mb-2.5 grid h-9 w-9 place-items-center rounded-lg ${p.tone}`}><Icon name={p.icon} size={17} /></span>
              <p className="font-display text-[13.5px] font-bold leading-snug text-ink">{p.title}</p>
              <p className="mt-1 text-[11.5px] leading-relaxed text-ink-3">{p.text}</p>
              {todayEntry ? (
                <div className="mt-3 flex flex-1 flex-col rounded-lg bg-paper px-3 py-2.5">
                  <p className="flex-1 text-[12.5px] leading-relaxed text-ink-2">{todayEntry.text}</p>
                  <p className="mt-2 flex items-center gap-1 text-[11px] font-bold text-pine"><Icon name="check" size={12} /> записано сегодня · +5 б.</p>
                </div>
              ) : (
                <>
                  <textarea className={`${INPUT_CLS} mt-3 flex-1`} rows={3} placeholder="Пара предложений…" value={drafts[p.type]} onChange={(e) => setDrafts((d) => ({ ...d, [p.type]: e.target.value }))} />
                  <Button
                    size="sm"
                    variant="soft"
                    className="mt-2.5 self-end"
                    onClick={() => {
                      if (drafts[p.type].trim().length < 5) return setErr("Напишите хотя бы пару слов — дневник для вас");
                      setErr("");
                      const res = writeReflection(p.type, drafts[p.type]);
                      if (!res.ok) return toast("Сегодня такая запись уже есть", "warn");
                      setDrafts((d) => ({ ...d, [p.type]: "" }));
                      toast("Запись сохранена: +5 баллов");
                    }}
                  >
                    <Icon name="pen" size={13} /> Записать
                  </Button>
                </>
              )}
            </div>
          </Reveal>
        );
      })}
      {err && <p className="-mt-1 text-[12px] font-semibold text-coral md:col-span-3">{err}</p>}
      <p className="text-[11.5px] text-ink-3 md:col-span-3">
        Лимит: максимум одна запись каждого типа в день — дневник про регулярность, а не про объём.
      </p>
    </div>
  );
}

/* ================= чек-лист I can… ================= */
function CanDoBlock({ userId }: { userId: string }) {
  const { db, setChecklist } = useApp();
  const state = db.checklists.find((c) => c.userId === userId);
  const labels = ["ещё нет", "почти", "уверенно"];
  const tones = ["bg-paper-2 text-ink-3", "bg-amber-soft text-[#8a5a10]", "bg-pine text-white"];
  const done = db.canDoList.filter((c) => (state?.items[c.id] ?? 0) === 2).length;
  return (
    <div className="rounded-xl border border-line bg-card p-5">
      <SectionTitle kicker="самооценка · can-do statements" title="Чек-лист «I can…»" right={<Chip tone="green">{done}/{db.canDoList.length} уверенно</Chip>} />
      <div className="grid gap-2 md:grid-cols-2">
        {db.canDoList.map((item) => {
          const v = state?.items[item.id] ?? 0;
          return (
            <div key={item.id} className="flex items-center justify-between gap-3 rounded-lg border border-line bg-paper px-3.5 py-2.5">
              <div className="min-w-0">
                <p className="text-[13px] font-semibold leading-snug text-ink">{item.text}</p>
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-ink-3">CEFR {item.cefr}</p>
              </div>
              <div className="flex shrink-0 gap-1">
                {[0, 1, 2].map((opt) => (
                  <button key={opt} onClick={() => setChecklist(item.id, opt)} title={labels[opt]} className={`h-8 cursor-pointer rounded-md px-2 text-[11px] font-bold transition-all ${v === opt ? tones[opt] : "bg-paper-2 text-ink-3 hover:bg-line"}`}>
                    {labels[opt]}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-paper-2">
        <div className="anim-bar h-full rounded-full bg-pine" style={{ width: `${(done / db.canDoList.length) * 100}%` }} />
      </div>
    </div>
  );
}

/* ================= страница рефлексии ученика ================= */
export function ReflectionView() {
  const { db, me } = useApp();
  if (!me) return null;
  const total = pointsOf(db, me.id);
  const lvl = levelFromPoints(total);
  const entries = db.reflections.filter((r) => r.userId === me.id).length;
  const stats: { icon: IconName; label: string; value: string; tone: string }[] = [
    { icon: "trophy", label: "Баллы", value: String(total), tone: "text-pine" },
    { icon: "star", label: "Уровень", value: lvl.short, tone: "text-amber" },
    { icon: "pen", label: "Записей в дневнике", value: String(entries), tone: "text-sky" },
  ];
  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-3 sm:grid-cols-3">
        {stats.map((s, i) => (
          <Reveal key={s.label} delay={i * 60}>
            <div className="card-hover flex items-center gap-3.5 rounded-xl border border-line bg-card p-4">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-paper-2 text-ink-2"><Icon name={s.icon} size={19} /></span>
              <div className="leading-tight">
                <p className={`font-display text-xl font-black ${s.tone}`}>{s.value}</p>
                <p className="text-[11.5px] font-semibold text-ink-3">{s.label}</p>
              </div>
            </div>
          </Reveal>
        ))}
      </div>
      <section>
        <SectionTitle kicker="дневник учебного прогресса" title="Три вопроса дня" right={isMentor(db, me.id) ? <Chip tone="amber"><Icon name="crown" size={11} /> наставник</Chip> : undefined} />
        <DiaryBlock userId={me.id} />
      </section>
      <CanDoBlock userId={me.id} />
    </div>
  );
}

/* ================= дашборд учителя (диагностика) ================= */
export function TeacherDashboard() {
  const { db, me } = useApp();
  const [gid, setGid] = useState("g1");
  if (!me) return null;
  const groups = me.role === "ADMIN" ? db.groups : db.groups.filter((g) => g.teacherId === me.id);
  const students = db.users.filter((u) => u.classGroupId === gid).sort((a, b) => pointsOf(db, b.id) - pointsOf(db, a.id));
  const total = students.reduce((s, u) => s + pointsOf(db, u.id), 0);
  const week = students.reduce((s, u) => s + weekPoints(db, u.id, 0), 0);
  const avgLevel = students.length ? Math.round((students.reduce((s, u) => s + levelFromPoints(pointsOf(db, u.id)).levelNo, 0) / students.length) * 10) / 10 : 0;
  const atRisk = inactiveStudents(db, 7).filter((a) => a.user.classGroupId === gid);
  const todayReflections = db.reflections.filter((r) => sameDay(r.at, now()) && students.some((s) => s.id === r.userId));
  const pending = db.queue.filter((q) => q.status === "pending").length;

  return (
    <div className="flex flex-col gap-6">
      <div className="anim-fade-up flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-night px-5 py-4 text-paper">
        <div className="leading-tight">
          <p className="text-[12px] text-paper/55">Дашборд учителя · {new Date().toLocaleDateString("ru-RU", { weekday: "long", day: "numeric", month: "long" })}</p>
          <h2 className="font-display text-xl font-black">Здравствуйте, {me.fullName}!</h2>
        </div>
        <Chip tone="night"><Icon name="shield" size={12} /> роль: {me.role} · fullName участников виден вам</Chip>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1.5">
          {groups.map((g) => (
            <button key={g.id} onClick={() => setGid(g.id)} className={`cursor-pointer rounded-lg border-2 px-4 py-2 text-[13.5px] font-bold transition ${gid === g.id ? "border-pine bg-pine-soft text-pine-deep" : "border-line bg-card text-ink-2 hover:border-ink-3/40"}`}>
              {g.name}
            </button>
          ))}
        </div>
        {pending > 0 && <Chip tone="coral"><Icon name="shield" size={11} /> в очереди модерации: {pending}</Chip>}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {([
          { label: "Учеников", value: String(students.length), icon: "users", tone: "text-pine" },
          { label: "Баллов суммарно", value: String(total), icon: "trophy", tone: "text-amber" },
          { label: "За эту неделю", value: `+${week}`, icon: "chart", tone: "text-sky" },
          { label: "Средний уровень", value: String(avgLevel), icon: "star", tone: "text-berry" },
        ] as { label: string; value: string; icon: IconName; tone: string }[]).map((s, i) => (
          <Reveal key={s.label} delay={i * 50}>
            <div className="card-hover rounded-xl border border-line bg-card p-4">
              <Icon name={s.icon} size={18} className={s.tone} />
              <p className="mt-2 font-display text-2xl font-black text-ink">{s.value}</p>
              <p className="text-[11.5px] font-semibold text-ink-3">{s.label}</p>
            </div>
          </Reveal>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        <Reveal>
          <div>
            <SectionTitle kicker="агрегат по группе" title={`Ученики ${groups.find((g) => g.id === gid)?.name ?? ""}`} />
            <div className="overflow-x-auto rounded-xl border border-line bg-card">
              <table className="w-full min-w-[560px] text-left text-[13px]">
                <thead>
                  <tr className="border-b border-line text-[11px] uppercase tracking-wider text-ink-3">
                    <th className="px-4 py-3 font-bold">Ученик</th>
                    <th className="px-3 py-3 font-bold">Баллы</th>
                    <th className="px-3 py-3 font-bold">Неделя</th>
                    <th className="px-3 py-3 font-bold">Дневник</th>
                    <th className="px-3 py-3 font-bold">Активность</th>
                  </tr>
                </thead>
                <tbody>
                  {students.map((u) => {
                    const p = pointsOf(db, u.id);
                    const risk = atRisk.find((a) => a.user.id === u.id);
                    const refl = db.reflections.filter((r) => r.userId === u.id).length;
                    return (
                      <tr key={u.id} className={`border-b border-line/60 last:border-0 hover:bg-paper-2/50 ${risk ? "border-l-4 border-l-amber bg-amber-soft/40" : ""}`}>
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2.5">
                            <Avatar user={u} size={30} mentor={isMentor(db, u.id)} />
                            <div className="leading-tight">
                              <p className="font-bold text-ink">{u.displayName}</p>
                              <p className="text-[11px] text-ink-3">{u.fullName}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-2.5 font-bold">{p}</td>
                        <td className="px-3 py-2.5"><span className={weekPoints(db, u.id, 0) > 0 ? "font-bold text-pine" : "text-ink-3"}>+{weekPoints(db, u.id, 0)}</span></td>
                        <td className="px-3 py-2.5 text-ink-2">{refl} зап.</td>
                        <td className="px-3 py-2.5">
                          {risk ? (
                            <Chip tone="amber"><Icon name="alert" size={11} /> {risk.days} дн. без активности</Chip>
                          ) : (
                            <span className="text-ink-2">{u.lastActiveAt > now() - 86_400_000 ? "сегодня" : new Date(u.lastActiveAt).toLocaleDateString("ru-RU", { day: "numeric", month: "short" })}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {atRisk.length > 0 && (
              <p className="mt-2.5 flex items-start gap-2 rounded-xl border border-amber/40 bg-amber-soft/50 px-4 py-3 text-[12.5px] font-semibold text-[#7a4d0d]">
                <Icon name="alert" size={15} className="mt-0.5 shrink-0" />
                {atRisk.length} уч. без активности 7+ дней — подсветка выше. Стоит написать в чат группы или подключить наставника тандема.
              </p>
            )}
          </div>
        </Reveal>

        <div className="flex flex-col gap-4">
          <Reveal delay={70}>
            <div className="rounded-xl border border-line bg-card p-5">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-3"><Icon name="pen" size={13} /> Рефлексия сегодня</p>
              <div className="mt-3 flex flex-col gap-2.5">
                {todayReflections.length === 0 && <p className="text-[12.5px] text-ink-3">Сегодня записей ещё нет.</p>}
                {todayReflections.map((r) => {
                  const u = db.users.find((x) => x.id === r.userId);
                  return (
                    <div key={r.id} className="rounded-lg bg-paper px-3 py-2">
                      <p className="text-[12px] font-bold text-ink">{u ? visibleName(me.role, u) : "—"} · {PROMPTS.find((p) => p.type === r.type)?.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-[12px] text-ink-2">{r.text}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </Reveal>
          <Reveal delay={130}>
            <div className="rounded-xl border border-line bg-night p-5 text-paper">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-paper/45"><Icon name="target" size={13} /> Диагностический блок</p>
              <ul className="mt-2.5 space-y-2 text-[12.5px] leading-relaxed text-paper/70">
                <li>• самооценка «I can…» сверяется с реальными результатами заданий;</li>
                <li>• дневник даёт учителю качественную картину без опросов;</li>
                <li>• риск-сигналы (7+ дней тишины) видны сразу на дашборде.</li>
              </ul>
            </div>
          </Reveal>
        </div>
      </div>
    </div>
  );
}
