import { useState } from "react";
import { useApp } from "../../lib/store";
import { timeAgo, visibleName } from "../../lib/logic";
import { Avatar, Button, Chip, Icon, INPUT_CLS, Reveal, SectionTitle } from "../../components/ui";

export function ModerationView() {
  const { db, me, moderate, addStopword, removeStopword, toast } = useApp();
  const [word, setWord] = useState("");
  if (!me) return null;
  const pending = db.queue.filter((q) => q.status === "pending");
  const resolved = db.queue.filter((q) => q.status !== "pending").slice(-6).reverse();
  const log = [...db.safetyLog].reverse();

  return (
    <div className="flex flex-col gap-6">
      {/* -------- очередь -------- */}
      <section>
        <SectionTitle kicker="модуль moderation · стоп-фильтр" title="Очередь модерации" right={<Chip tone={pending.length ? "coral" : "green"}>{pending.length ? `${pending.length} ждут решения` : "очередь пуста"}</Chip>} />
        {pending.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line bg-card/60 px-6 py-10 text-center">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-pine-soft text-pine"><Icon name="shield" size={22} /></span>
            <p className="mt-3 font-display text-[14px] font-bold text-ink">Все сообщения проверены</p>
            <p className="mx-auto mt-1 max-w-sm text-[12.5px] text-ink-3">Новые автоскрытия появятся здесь автоматически — фильтр срабатывает в момент отправки.</p>
          </div>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {pending.map((item, i) => {
              const msg = db.messages.find((m) => m.id === item.messageId);
              const author = db.users.find((u) => u.id === msg?.authorId);
              const group = db.groups.find((g) => g.id === msg?.classGroupId);
              return (
                <Reveal key={item.id} delay={i * 60}>
                  <div className="card-hover rounded-xl border-2 border-coral/30 bg-card p-4">
                    <div className="flex items-center gap-2.5">
                      {author && <Avatar user={author} size={34} />}
                      <div className="min-w-0 flex-1 leading-tight">
                        <p className="truncate text-[13.5px] font-bold text-ink">{author ? visibleName(me.role, author) : "—"}</p>
                        <p className="text-[11.5px] text-ink-3">чат {group?.name} · {timeAgo(item.at)}</p>
                      </div>
                      <Chip tone="coral"><Icon name="alert" size={11} /> автоскрытие</Chip>
                    </div>
                    <p className="mt-3 rounded-lg border border-coral/25 bg-coral-soft/50 px-3.5 py-2.5 text-[13.5px] leading-relaxed text-[#7c3018]">
                      <span className="select-none blur-[4px]">{msg?.content ?? "—"}</span>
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
          </div>
        )}
        {resolved.length > 0 && (
          <p className="mt-3 text-[12px] text-ink-3">Недавние решения: {resolved.map((r) => `${r.status === "approved" ? "одобрено" : "скрыто"} (${timeAgo(r.at)})`).join(" · ")}</p>
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
        {/* -------- SafetyLog -------- */}
        <Reveal>
          <section>
            <SectionTitle kicker="append-only · никогда не удаляется" title="SafetyLog" right={<Chip tone="ink"><Icon name="lock" size={11} /> {log.length} записей</Chip>} />
            <div className="max-h-[420px] overflow-y-auto rounded-xl border border-line bg-card">
              {log.map((e) => {
                const actor = db.users.find((u) => u.id === e.actorId);
                const tone = e.action === "AUTO_HIDE" || e.action === "BLOCK_TEXT" ? "coral" : e.action === "REMOVE_MESSAGE" ? "amber" : "green";
                return (
                  <div key={e.id} className="flex items-start gap-3 border-b border-line/60 px-4 py-2.5 last:border-0">
                    <Chip tone={tone as "coral" | "amber" | "green"} className="mt-0.5 shrink-0">{e.action}</Chip>
                    <div className="min-w-0 flex-1 leading-tight">
                      <p className="text-[12.5px] font-bold text-ink">{e.target}</p>
                      <p className="text-[11.5px] text-ink-3">{e.reason} · актер: {actor ? visibleName(me.role, actor) : "система"}</p>
                    </div>
                    <span className="shrink-0 text-[11px] text-ink-3">{timeAgo(e.at)}</span>
                  </div>
                );
              })}
            </div>
          </section>
        </Reveal>

        {/* -------- словарь стоп-слов -------- */}
        <Reveal delay={70}>
          <section>
            <SectionTitle kicker="конфигурируется учителем/админом" title="Стоп-слова" />
            <div className="rounded-xl border border-line bg-card p-4">
              <div className="flex gap-2">
                <input className={INPUT_CLS} placeholder="Новое слово…" value={word} onChange={(e) => setWord(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && word.trim()) { addStopword(word); setWord(""); toast("Слово добавлено в фильтр"); } }} />
                <Button onClick={() => { if (word.trim()) { addStopword(word); setWord(""); toast("Слово добавлено в фильтр"); } }}><Icon name="plus" size={14} /></Button>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {db.stopwords.map((w) => (
                  <span key={w} className="flex items-center gap-1 rounded-full bg-coral-soft px-2.5 py-1 text-[12px] font-bold text-[#8f341a]">
                    {w}
                    <button onClick={() => { removeStopword(w); toast("Слово убрано из фильтра", "warn"); }} className="cursor-pointer opacity-60 transition hover:opacity-100" aria-label={`Убрать ${w}`}>
                      <Icon name="x" size={11} strokeWidth={3} />
                    </button>
                  </span>
                ))}
              </div>
              <p className="mt-3 text-[11.5px] leading-relaxed text-ink-3">
                Фильтр проверяет сообщения чата, тексты работ и комментарии peer-review в момент отправки.
                Срабатывание → автоскрытие (hidden) + запись в очередь и SafetyLog.
              </p>
            </div>
          </section>
        </Reveal>
      </div>
    </div>
  );
}
