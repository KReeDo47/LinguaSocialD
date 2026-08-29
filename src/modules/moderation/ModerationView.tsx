import { useState } from "react";
import { useApp } from "../../lib/store";
import { canViewFullName, clockTime, timeAgo } from "../../lib/logic";
import { Avatar, Button, Chip, EmptyState, Icon, INPUT_CLS, Reveal, SectionTitle } from "../../components/ui";

export function ModerationView() {
  const { db, me, moderate, addStopword, removeStopword, toast } = useApp();
  const [word, setWord] = useState("");
  if (!me || me.role === "STUDENT") return null;

  const pending = db.queue.filter((q) => q.status === "pending").sort((a, b) => b.at - a.at);
  const resolved = db.queue.filter((q) => q.status !== "pending").sort((a, b) => b.at - a.at);
  const log = db.safetyLog.slice().reverse();
  const viewFull = canViewFullName(me.role);

  return (
    <div className="flex flex-col gap-6">
      {/* -------- очередь -------- */}
      <section>
        <SectionTitle kicker="модуль moderation · стоп-фильтр" title="Очередь модерации" right={<Chip tone={pending.length ? "coral" : "green"}>{pending.length ? `${pending.length} ждут решения` : "очередь пуста"}</Chip>} />
        <div className="grid gap-3 lg:grid-cols-2">
          {pending.map((item, i) => {
            const msg = db.messages.find((m) => m.id === item.messageId);
            const author = db.users.find((u) => u.id === msg?.authorId);
            const group = db.groups.find((g) => g.id === msg?.groupId);
            return (
              <Reveal key={item.id} delay={i * 60}>
                <div className="card-hover rounded-xl border-2 border-coral/30 bg-card p-4">
                  <div className="flex items-center gap-2.5">
                    {author && <Avatar user={author} size={34} />}
                    <div className="min-w-0 flex-1 leading-tight">
                      <p className="truncate text-[13.5px] font-bold text-ink">
                        {author ? (viewFull ? author.fullName : author.displayName) : "—"}
                      </p>
                      <p className="text-[11.5px] text-ink-3">чат {group?.name} · {timeAgo(item.at)}</p>
                    </div>
                    <Chip tone="coral"><Icon name="alert" size={11} /> автоскрытие</Chip>
                  </div>
                  <p className="mt-3 rounded-lg border border-coral/25 bg-coral-soft/50 px-3.5 py-2.5 text-[13.5px] leading-relaxed text-[#7c3018]">
                    <span className="select-none blur-[4px]">{msg?.text ?? "—"}</span>
                  </p>
                  <p className="mt-2 flex items-center gap-1.5 text-[12px] font-bold text-coral"><Icon name="shield" size={13} /> {item.reason}</p>
                  <div className="mt-3 flex gap-2">
                    <Button size="sm" variant="ghost" onClick={() => { moderate(item.id, "approved"); toast("Сообщение возвращено в чат, действие записано в SafetyLog"); }}>
                      <Icon name="check" size={13} /> Одобрить
                    </Button>
                    <Button size="sm" variant="danger" onClick={() => { moderate(item.id, "removed"); toast("Сообщение скрыто навсегда, действие записано в SafetyLog", "warn"); }}>
                      <Icon name="trash" size={13} /> Скрыть навсегда
                    </Button>
                  </div>
                </div>
              </Reveal>
            );
          })}
          {pending.length === 0 && (
            <div className="lg:col-span-2">
              <EmptyState icon="shield" title="Тишина и порядок" text="Все скрытые фильтром сообщения разобраны. Новые попадания со стоп-словами появятся здесь автоматически." />
            </div>
          )}
        </div>
        {resolved.length > 0 && (
          <div className="mt-4">
            <p className="mb-2 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-3">Разобрано ранее · {resolved.length}</p>
            <div className="flex flex-col gap-1.5">
              {resolved.slice(0, 5).map((item) => {
                const msg = db.messages.find((m) => m.id === item.messageId);
                const author = db.users.find((u) => u.id === msg?.authorId);
                return (
                  <div key={item.id} className="flex items-center gap-3 rounded-lg border border-line bg-paper px-3.5 py-2 text-[12.5px]">
                    <Icon name={item.status === "approved" ? "check" : "x"} size={14} className={item.status === "approved" ? "text-pine" : "text-coral"} />
                    <p className="min-w-0 flex-1 truncate text-ink-2">
                      {author ? (viewFull ? author.fullName : author.displayName) : "—"} · {item.reason}
                    </p>
                    <Chip tone={item.status === "approved" ? "green" : "coral"}>{item.status === "approved" ? "одобрено" : "скрыто"}</Chip>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
        {/* -------- SafetyLog -------- */}
        <Reveal>
          <section>
            <SectionTitle kicker="append-only · никогда не удаляется" title="SafetyLog" right={<Chip tone="ink"><Icon name="lock" size={11} /> только дописывание</Chip>} />
            <div className="max-h-[420px] overflow-y-auto rounded-xl border border-line bg-card">
              {log.map((e) => {
                const actor = db.users.find((u) => u.id === e.actorId);
                return (
                  <div key={e.id} className="flex items-start gap-3 border-b border-line/60 px-4 py-3 text-[12.5px] last:border-0">
                    <span className={`mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full ${e.action === "AUTO_HIDE" || e.action === "BLOCK_TEXT" ? "bg-coral-soft text-coral" : e.action.startsWith("CONFIG") ? "bg-sky-soft text-sky" : "bg-pine-soft text-pine-deep"}`}>
                      <Icon name={e.action === "AUTO_HIDE" || e.action === "BLOCK_TEXT" ? "alert" : e.action === "CREATE_USER" ? "plus" : "shield"} size={13} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-ink">
                        {e.action} <span className="font-semibold text-ink-2">· {e.target}</span>
                      </p>
                      <p className="text-ink-2">{e.reason}</p>
                      <p className="mt-0.5 text-[11px] text-ink-3">
                        актор: {actor ? (viewFull ? actor.fullName : actor.displayName) : "система (фильтр)"} · {timeAgo(e.at)} · {clockTime(e.at)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </Reveal>

        {/* -------- стоп-слова -------- */}
        <Reveal delay={80}>
          <section>
            <SectionTitle kicker="словарь фильтра" title="Стоп-слова" />
            <div className="rounded-xl border border-line bg-card p-4">
              <div className="flex gap-2">
                <input className={INPUT_CLS} placeholder="новое слово…" value={word} onChange={(e) => setWord(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && word.trim()) { addStopword(word); setWord(""); toast("Слово добавлено в фильтр"); } }} />
                <Button variant="soft" onClick={() => { if (word.trim()) { addStopword(word); setWord(""); toast("Слово добавлено в фильтр"); } }} aria-label="Добавить"><Icon name="plus" size={15} /></Button>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {db.stopwords.map((w) => (
                  <span key={w} className="group inline-flex items-center gap-1 rounded-full bg-coral-soft py-1 pl-3 pr-1.5 text-[12px] font-bold text-[#9c3a1e]">
                    {w}
                    <button onClick={() => { removeStopword(w); toast(`«${w}» убрано из фильтра`, "warn"); }} className="grid h-4.5 w-4.5 cursor-pointer place-items-center rounded-full transition hover:bg-coral hover:text-white" aria-label={`Убрать ${w}`}>
                      <Icon name="x" size={10} strokeWidth={3} />
                    </button>
                  </span>
                ))}
              </div>
              <p className="mt-3.5 border-t border-line pt-3 text-[11.5px] leading-relaxed text-ink-3">
                Фильтр применяется к чату, текстам peer-review и комментариям. Каждое срабатывание —
                автоскрытие + запись в SafetyLog с актором «система». Изменения словаря тоже логируются.
              </p>
            </div>
          </section>
        </Reveal>
      </div>
    </div>
  );
}
