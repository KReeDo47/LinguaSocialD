import { useState } from "react";
import { useApp } from "../lib/store";
import { levelFromPoints, pointsOf } from "../lib/logic";
import { Button, Chip, Icon, INPUT_CLS, Reveal, SectionTitle } from "../components/ui";

export function AdminView() {
  const { db, me, saveBadgeRule, resetDemo, toast } = useApp();
  const [drafts, setDrafts] = useState<Record<string, number>>({});
  const [confirmReset, setConfirmReset] = useState(false);
  if (!me || me.role !== "ADMIN") return null;

  const teachers = db.users.filter((u) => u.role === "TEACHER");
  const students = db.users.filter((u) => u.role === "STUDENT");

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(db, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "linguasocial-snapshot.json";
    a.click();
    URL.revokeObjectURL(url);
    toast("Снимок данных выгружен");
  };

  return (
    <div className="flex flex-col gap-6">
      <Reveal>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            { label: "Учителей", value: teachers.length, icon: "users", tone: "text-pine" },
            { label: "Учеников", value: students.length, icon: "home", tone: "text-amber" },
            { label: "Групп", value: db.groups.length, icon: "chat", tone: "text-sky" },
            { label: "Записей в ledger", value: db.ledger.length, icon: "trophy", tone: "text-berry" },
          ].map((s, i) => (
            <div key={s.label} className={`card-hover rounded-xl border border-line bg-card p-4 anim-fade-up`} style={{ animationDelay: `${i * 60}ms` }}>
              <Icon name={s.icon as import("../components/ui").IconName} size={18} className={s.tone} />
              <p className="mt-2 font-display text-2xl font-black text-ink">{s.value}</p>
              <p className="text-[11.5px] font-semibold text-ink-3">{s.label}</p>
            </div>
          ))}
        </div>
      </Reveal>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* -------- правила бейджей -------- */}
        <Reveal>
          <section>
            <SectionTitle kicker="конфигурируемые правила" title="Пороги бейджей" right={<Chip tone="ink">хранятся в БД</Chip>} />
            <div className="rounded-xl border border-line bg-card">
              {db.badgeRules.map((r) => {
                const draft = drafts[r.id] ?? r.threshold;
                const dirty = draft !== r.threshold;
                return (
                  <div key={r.id} className="flex items-center gap-3 border-b border-line/60 px-4 py-3 last:border-0">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full" style={{ background: `hsl(${r.hue} 55% 88%)`, color: `hsl(${r.hue} 50% 32%)` }}>
                      <Icon name="medal" size={16} strokeWidth={2} />
                    </span>
                    <div className="min-w-0 flex-1 leading-tight">
                      <p className="text-[13px] font-bold text-ink">{r.title}</p>
                      <p className="text-[11.5px] text-ink-3">{r.description} · метрика: {r.metric}</p>
                    </div>
                    <input
                      type="number"
                      min={1}
                      value={draft}
                      onChange={(e) => setDrafts((d) => ({ ...d, [r.id]: parseInt(e.target.value || "0", 10) }))}
                      className={`${INPUT_CLS} !w-20 !px-2 !py-1.5 text-center font-bold`}
                    />
                    <Button size="sm" variant={dirty ? "primary" : "ghost"} disabled={!dirty} onClick={() => { saveBadgeRule(r.id, draft); toast(`«${r.title}»: порог = ${draft}`); }}>
                      ОК
                    </Button>
                  </div>
                );
              })}
            </div>
            <p className="mt-2 text-[12px] text-ink-2">Пороги применяются мгновенно ко всем ученикам — бейджи пересчитываются как чистая функция от данных.</p>
          </section>
        </Reveal>

        <div className="flex flex-col gap-6">
          {/* -------- структура -------- */}
          <Reveal delay={70}>
            <section>
              <SectionTitle kicker="структура платформы" title="Группы и учителя" />
              <div className="flex flex-col gap-3">
                {db.groups.map((g) => {
                  const t = db.users.find((u) => u.id === g.teacherId);
                  const members = students.filter((s) => s.classGroupId === g.id);
                  const avg = members.length ? Math.round(members.reduce((s, m) => s + pointsOf(db, m.id), 0) / members.length) : 0;
                  return (
                    <div key={g.id} className="card-hover rounded-xl border border-line bg-card p-4">
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-display text-[15px] font-bold text-ink">{g.name}</p>
                        <Chip tone="green">уровень группы ≈ {levelFromPoints(avg).short}</Chip>
                      </div>
                      <p className="mt-1 text-[12.5px] text-ink-2">
                        Куратор: <b className="text-ink">{t?.fullName}</b> · {members.length} учеников · {avg} б. в среднем
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>
          </Reveal>

          {/* -------- данные -------- */}
          <Reveal delay={130}>
            <section>
              <SectionTitle kicker="данные демо-среды" title="Снимок и сброс" />
              <div className="rounded-xl border border-line bg-card p-4">
                <div className="flex flex-wrap gap-2">
                  <Button variant="soft" onClick={exportJson}><Icon name="doc" size={14} /> Экспорт JSON</Button>
                  {!confirmReset ? (
                    <Button variant="ghost" onClick={() => setConfirmReset(true)}><Icon name="refresh" size={14} /> Сбросить демо</Button>
                  ) : (
                    <Button variant="danger" onClick={() => { resetDemo(); setConfirmReset(false); toast("Демо-данные восстановлены из сида"); }}>
                      <Icon name="alert" size={14} /> Точно сбросить?
                    </Button>
                  )}
                </div>
                <p className="mt-3 text-[12px] leading-relaxed text-ink-3">
                  Сброс возвращает сид: 12 учеников, 3 недели истории PointsLedger, очередь модерации
                  с одним автоскрытым сообщением. Ledger и SafetyLog в реальной системе append-only —
                  здесь сброс имитирует развёртывание свежей БД.
                </p>
              </div>
            </section>
          </Reveal>
        </div>
      </div>
    </div>
  );
}
