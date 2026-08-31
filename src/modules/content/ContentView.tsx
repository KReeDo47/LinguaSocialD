import { useMemo, useState } from "react";
import { useApp } from "../../lib/store";
import { isMentor, pointsOf, unitState } from "../../lib/logic";
import { Button, Chip, Icon, INPUT_CLS, Modal, Reveal, SectionTitle } from "../../components/ui";
import type { Question, Task, Unit } from "../../lib/types";

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

/* ================= игровое задание ================= */
function TaskPlayer({ unit, task, onClose }: { unit: Unit; task: Task; onClose: () => void }) {
  const { submitTask, toast } = useApp();
  const [qi, setQi] = useState(0);
  const [phase, setPhase] = useState<"intro" | "run" | "done">("intro");
  const [picked, setPicked] = useState("");
  const [built, setBuilt] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [earned, setEarned] = useState(0);
  const [shake, setShake] = useState(false);

  const q: Question = task.questions[qi];
  const currentAnswer = q.kind === "build" ? built.join(" ") : picked;
  const isRight = checked && norm(currentAnswer) === norm(q.answer);

  const check = () => {
    if (!currentAnswer.trim()) return;
    setChecked(true);
    if (norm(currentAnswer) === norm(q.answer)) setCorrectCount((c) => c + 1);
    else {
      setShake(true);
      window.setTimeout(() => setShake(false), 500);
    }
  };

  const next = () => {
    if (qi + 1 < task.questions.length) {
      setQi(qi + 1);
      setPicked("");
      setBuilt([]);
      setChecked(false);
      return;
    }
    const score = Math.round(((correctCount) / task.questions.length) * 100);
    const pts = submitTask(unit.id, task, score);
    setEarned(pts);
    setPhase("done");
  };

  if (phase === "intro") {
    return (
      <div>
        <p className="text-[12px] font-bold uppercase tracking-widest text-pine">{unit.title} · {unit.subtitle}</p>
        <h4 className="mt-1 font-display text-xl font-bold text-ink">{task.title}</h4>
        <p className="mt-2 text-[13.5px] text-ink-2">
          {task.questions.length} вопроса · до <b className="text-ink">{task.points} баллов</b> в журнал.
          Баллы начисляются пропорционально результату, каждая попытка фиксируется — платформа
          смотрит на последние 3 попытки юнита.
        </p>
        <div className="mt-4 flex gap-2">
          <Button size="lg" onClick={() => setPhase("run")}>Начать <Icon name="arrowRight" size={16} /></Button>
          <Button size="lg" variant="ghost" onClick={onClose}>Позже</Button>
        </div>
      </div>
    );
  }

  if (phase === "done") {
    const score = Math.round((correctCount / task.questions.length) * 100);
    return (
      <div className="text-center">
        <span className={`anim-pop mx-auto grid h-20 w-20 place-items-center rounded-full ${score >= 60 ? "bg-pine-soft text-pine" : "bg-amber-soft text-amber"}`}>
          <Icon name={score >= 60 ? "star" : "target"} size={34} strokeWidth={2} />
        </span>
        <h4 className="mt-4 font-display text-2xl font-black text-ink">{score}%</h4>
        <p className="mt-1 text-[13.5px] text-ink-2">
          {correctCount} из {task.questions.length} верно ·{" "}
          <b className="text-pine">+{earned} баллов</b> записаны в PointsLedger
        </p>
        {score < 60 && (
          <p className="mx-auto mt-3 max-w-sm rounded-lg bg-amber-soft px-3 py-2 text-[12.5px] font-semibold text-[#7a4d0d]">
            Если последние 3 задания юнита дают средний балл ниже 60%, платформа порекомендует повтор перед новым юнитом.
          </p>
        )}
        <Button size="lg" className="mt-5" onClick={onClose}>Вернуться к курсу</Button>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4 flex items-center gap-2">
        {task.questions.map((_, i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${i < qi ? "bg-pine" : i === qi ? "bg-amber" : "bg-line"}`} />
        ))}
        <span className="ml-2 text-[12px] font-bold text-ink-3">{qi + 1}/{task.questions.length}</span>
      </div>

      <p className="font-display text-[15px] font-bold leading-snug text-ink">{q.prompt}</p>

      <div className={`mt-4 ${shake ? "anim-shake" : ""}`}>
        {q.kind === "choice" && (
          <div className="grid gap-2">
            {q.options?.map((opt) => {
              const state = checked ? (norm(opt) === norm(q.answer) ? "right" : opt === picked ? "wrong" : "dim") : "idle";
              return (
                <button
                  key={opt}
                  disabled={checked}
                  onClick={() => setPicked(opt)}
                  className={`flex cursor-pointer items-center justify-between rounded-xl border-2 px-4 py-2.5 text-left text-[14px] font-semibold transition-all ${
                    state === "right" ? "border-pine bg-pine-soft text-pine-deep"
                      : state === "wrong" ? "border-coral bg-coral-soft text-[#8f341a]"
                      : state === "dim" ? "border-line bg-paper text-ink-3"
                      : picked === opt ? "border-pine bg-card shadow-sm" : "border-line bg-card hover:border-ink-3/50"
                  }`}
                >
                  {opt}
                  {state === "right" && <Icon name="check" size={16} strokeWidth={2.6} />}
                  {state === "wrong" && <Icon name="x" size={16} strokeWidth={2.6} />}
                </button>
              );
            })}
          </div>
        )}

        {q.kind === "fill" && (
          <div>
            <input
              className={INPUT_CLS}
              autoFocus
              placeholder="Введите ответ…"
              value={picked}
              disabled={checked}
              onChange={(e) => setPicked(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && (checked ? next() : check())}
            />
            {checked && (
              <p className={`mt-2 text-[13px] font-semibold ${isRight ? "text-pine" : "text-coral"}`}>
                {isRight ? "Верно!" : <>Правильный ответ: <b>{q.answer}</b></>}
              </p>
            )}
          </div>
        )}

        {q.kind === "build" && (
          <div>
            <div className="mb-3 flex min-h-[52px] flex-wrap items-center gap-1.5 rounded-xl border-2 border-dashed border-line bg-paper-2/60 p-2.5">
              {built.length === 0 && <span className="px-1 text-[13px] text-ink-3">Собирайте предложение из слов ниже…</span>}
              {built.map((w, i) => (
                <button key={`${w}-${i}`} onClick={() => !checked && setBuilt((b) => b.filter((_, j) => j !== i))} className="anim-pop cursor-pointer rounded-lg bg-night px-2.5 py-1 text-[13px] font-semibold text-paper transition hover:bg-coral">
                  {w}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {q.options?.map((w, i) => {
                const used = built.filter((x) => x === w).length >= q.options!.filter((x) => x === w).length;
                return (
                  <button key={`${w}-${i}`} disabled={used || checked} onClick={() => setBuilt((b) => [...b, w])} className={`cursor-pointer rounded-lg border-2 px-2.5 py-1 text-[13px] font-semibold transition ${used ? "border-line text-ink-3 opacity-40" : "border-line bg-card hover:border-pine hover:text-pine"}`}>
                    {w}
                  </button>
                );
              })}
            </div>
            {checked && (
              <p className={`mt-2 text-[13px] font-semibold ${isRight ? "text-pine" : "text-coral"}`}>
                {isRight ? "Верно!" : <>Правильно: <b>{q.answer}</b></>}
              </p>
            )}
          </div>
        )}
      </div>

      {checked && !isRight && q.hint && (
        <p className="mt-3 flex items-center gap-1.5 rounded-lg bg-sky-soft px-3 py-2 text-[12.5px] font-semibold text-[#275d7e]">
          <Icon name="sparkle" size={14} /> Подсказка: {q.hint}
        </p>
      )}

      <div className="mt-5 flex justify-end gap-2">
        {!checked ? (
          <Button onClick={check} disabled={!currentAnswer.trim()}>Проверить</Button>
        ) : (
          <Button variant={isRight ? "primary" : "amber"} onClick={next}>
            {qi + 1 < task.questions.length ? "Дальше" : "Завершить"} <Icon name="arrowRight" size={15} />
          </Button>
        )}
      </div>
    </div>
  );
}

/* ================= обзор курса ================= */
export function ContentView({ teacherMode = false }: { teacherMode?: boolean }) {
  const { db, me } = useApp();
  const [activeTask, setActiveTask] = useState<{ unit: Unit; task: Task } | null>(null);
  const course = db.courses[0];
  const viewer = teacherMode ? db.users.find((u) => u.id === "s1") : me;

  const states = useMemo(
    () => (viewer ? course.units.map((_, i) => unitState(db, viewer.id, course, i)) : []),
    [db, viewer, course],
  );

  if (!me) return null;

  /* -------- режим учителя: карта адаптивных ветвлений группы -------- */
  if (teacherMode) {
    const rows = db.users.filter((u) => u.role === "STUDENT").map((u) => {
      const flagged = course.units
        .map((unit, i) => ({ unit, st: unitState(db, u.id, course, i) }))
        .filter(({ st }) => st.adviseRepeat || (st.locked && st.lockReason));
      return { u, flagged, points: pointsOf(db, u.id) };
    });
    return (
      <div>
        <SectionTitle kicker="модуль content · адаптивное ветвление" title="Курс и рекомендации группы" />
        <div className="mb-5 grid gap-3 sm:grid-cols-4">
          {course.units.map((u, i) => (
            <Reveal key={u.id} delay={i * 70}>
              <div className="card-hover rounded-xl border border-line bg-card p-4">
                <p className="font-display text-[11px] font-bold text-pine">Юнит {i + 1}</p>
                <p className="mt-1 font-display text-[14px] font-bold leading-tight text-ink">{u.title}</p>
                <p className="mt-0.5 text-[12px] text-ink-3">{u.subtitle} · {u.tasks.length} задания</p>
              </div>
            </Reveal>
          ))}
        </div>
        <div className="overflow-x-auto rounded-xl border border-line bg-card">
          <table className="w-full min-w-[560px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-line text-[11px] uppercase tracking-wider text-ink-3">
                <th className="px-4 py-3 font-bold">Ученик</th>
                <th className="px-3 py-3 font-bold">Баллы</th>
                <th className="px-3 py-3 font-bold">Адаптивная рекомендация</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ u, flagged, points }) => (
                <tr key={u.id} className="border-b border-line/60 last:border-0 hover:bg-paper-2/50">
                  <td className="px-4 py-2.5 font-bold text-ink">{u.displayName} <span className="font-normal text-ink-3">· {db.groups.find((g) => g.id === u.groupId)?.name}</span></td>
                  <td className="px-3 py-2.5">{points}</td>
                  <td className="px-3 py-2.5">
                    {flagged.length === 0 ? (
                      <Chip tone="green"><Icon name="check" size={12} /> движется по плану</Chip>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {flagged.map(({ unit, st }) => (
                          <Chip key={unit.id} tone={st.adviseRepeat ? "amber" : "coral"}>
                            <Icon name={st.adviseRepeat ? "refresh" : "lock"} size={12} />
                            {st.adviseRepeat ? `повтор: ${unit.title}` : unit.title}
                          </Chip>
                        ))}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 flex items-start gap-2 text-[12.5px] text-ink-2">
          <Icon name="target" size={15} className="mt-0.5 shrink-0 text-pine" />
          Правило ветвления: средний результат последних 3 заданий юнита ниже 60% → следующий юнит блокируется, пока ученик не повторит материал. Правило одинаково для всех и не зависит от места в рейтинге.
        </p>
      </div>
    );
  }

  /* -------- режим ученика -------- */
  const doneAll = states.reduce((s, st, i) => s + (course.units[i].tasks.filter((t) => st.bestByTask[t.id] !== undefined).length), 0);
  const totalTasks = course.units.reduce((s, u) => s + u.tasks.length, 0);

  return (
    <div>
      <SectionTitle
        kicker={`${course.language} · ${course.cefr}`}
        title={course.title}
        right={<Chip tone="green">{doneAll}/{totalTasks} заданий</Chip>}
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        {/* путь юнитов */}
        <div className="flex flex-col gap-4">
          {course.units.map((unit, i) => {
            const st = states[i];
            return (
              <Reveal key={unit.id} delay={i * 60}>
                <div className={`relative rounded-xl border-2 bg-card p-4 transition-all sm:p-5 ${i < course.units.length - 1 ? "unit-connector" : ""} ${st.locked ? "border-line opacity-70" : st.adviseRepeat ? "border-amber" : "border-line hover:border-pine/50"}`}>
                  <div className="flex items-start gap-3.5">
                    <span className={`relative z-10 grid h-12 w-12 shrink-0 place-items-center rounded-xl font-display text-[15px] font-black ${st.locked ? "bg-paper-2 text-ink-3" : st.doneCount === unit.tasks.length && !st.adviseRepeat ? "bg-pine text-white" : st.adviseRepeat ? "bg-amber text-night anim-pulse-ring" : "bg-night text-paper"}`}>
                      {st.locked ? <Icon name="lock" size={18} /> : st.doneCount === unit.tasks.length && !st.adviseRepeat ? <Icon name="check" size={20} strokeWidth={2.6} /> : i + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-[15.5px] font-bold text-ink">{unit.title}</h3>
                        <span className="text-[12px] font-semibold text-ink-3">{unit.subtitle}</span>
                      </div>
                      {st.locked ? (
                        <p className="mt-1.5 flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-2"><Icon name="lock" size={13} /> {st.lockReason}</p>
                      ) : st.adviseRepeat ? (
                        <p className="mt-1.5 flex items-start gap-1.5 rounded-lg bg-amber-soft px-2.5 py-1.5 text-[12.5px] font-bold text-[#7a4d0d]">
                          <Icon name="refresh" size={14} className="mt-px shrink-0" />
                          Средний балл последних 3 заданий — {Math.round(st.last3.reduce((s, x) => s + x, 0) / st.last3.length)}%. Повторите юнит: перепройдите задания, следующий юнит откроется автоматически.
                        </p>
                      ) : (
                        <p className="mt-1 text-[12.5px] text-ink-2">{st.doneCount} из {unit.tasks.length} заданий готово</p>
                      )}
                    </div>
                  </div>

                  {!st.locked && (
                    <div className="mt-3.5 grid gap-2 pl-0 sm:pl-[62px]">
                      {unit.tasks.map((task) => {
                        const best = st.bestByTask[task.id];
                        return (
                          <div key={task.id} className="flex items-center gap-3 rounded-lg border border-line bg-paper px-3.5 py-2.5 transition hover:border-pine/40">
                            <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-[11px] font-black ${best !== undefined ? (best >= 60 ? "bg-pine-soft text-pine-deep" : "bg-amber-soft text-[#7a4d0d]") : "bg-paper-2 text-ink-3"}`}>
                              {best !== undefined ? `${best}` : "•"}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-[13.5px] font-bold text-ink">{task.title}</p>
                              <p className="text-[11.5px] text-ink-3">{task.questions.length} вопроса · до {task.points} б.</p>
                            </div>
                            <Button size="sm" variant={best !== undefined ? "ghost" : "primary"} onClick={() => setActiveTask({ unit, task })}>
                              {best !== undefined ? <><Icon name="refresh" size={13} /> Ещё раз</> : <><Icon name="arrowRight" size={13} /> Пройти</>}
                            </Button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </Reveal>
            );
          })}
        </div>

        {/* правая колонка */}
        <aside className="flex flex-col gap-4">
          <Reveal>
            <div className="rounded-xl border border-line bg-night p-5 text-paper">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-paper/50">Как работает ветвление</p>
              <ul className="mt-3 space-y-2.5 text-[12.5px] leading-relaxed text-paper/75">
                <li className="flex gap-2"><Icon name="chart" size={14} className="mt-0.5 shrink-0 text-amber" /> Каждая попытка попадает в журнал — учитываются последние 3.</li>
                <li className="flex gap-2"><Icon name="refresh" size={14} className="mt-0.5 shrink-0 text-amber" /> Средний балл &lt; 60% → рекомендация повтора, следующий юнит ждёт.</li>
                <li className="flex gap-2"><Icon name="star" size={14} className="mt-0.5 shrink-0 text-amber" /> Перепрохождение не штрафуется: лучший результат каждого задания растёт.</li>
              </ul>
            </div>
          </Reveal>
          <Reveal delay={80}>
            <div className="rounded-xl border border-line bg-card p-5">
              <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-3"><Icon name="users" size={13} /> Тандем помогает</p>
              <p className="mt-2 text-[13px] leading-relaxed text-ink-2">
                Застряли на юните? Напишите в чат группы или попросите наставника тандема —
                объяснение другу закрепляет материал у обоих.
              </p>
              {viewer && isMentor(db, viewer.id) && <Chip tone="amber" className="mt-3"><Icon name="crown" size={12} /> вы — языковой наставник</Chip>}
              {viewer && <p className="mt-2 text-[12px] font-bold text-pine">{pointsOf(db, viewer.id)} баллов суммарно</p>}
            </div>
          </Reveal>
        </aside>
      </div>

      <Modal open={!!activeTask} onClose={() => setActiveTask(null)} title="Задание курса">
        {activeTask && <TaskPlayer unit={activeTask.unit} task={activeTask.task} onClose={() => setActiveTask(null)} />}
      </Modal>
    </div>
  );
}
