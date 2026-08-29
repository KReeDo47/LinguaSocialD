import { useState } from "react";
import { useApp } from "../lib/store";
import { Avatar, Button, Chip, Icon, INPUT_CLS } from "../components/ui";
import type { Role } from "../lib/types";

const PHRASES = ["Hello!", "Bonjour!", "¡Hola!", "Hallo!", "Ciao!", "こんにちは!", "你好!", "Merhaba!", "Olá!", "Γειά σου!", "Hej!", "Ahoj!", "Здравствуйте!", "Hi there!"];

const ROLE_LABEL: Record<Role, string> = { STUDENT: "Ученик · 7 «А»", TEACHER: "Учитель", ADMIN: "Администратор" };

export function AuthPage({ navigate }: { navigate: (r: string) => void }) {
  const { db, login, toast } = useApp();
  const accounts = [db.users.find((u) => u.id === "s1")!, db.users.find((u) => u.id === "u-t1")!, db.users.find((u) => u.id === "u-admin")!].filter(Boolean);
  const [selected, setSelected] = useState(accounts[0]?.id ?? "");
  const [password, setPassword] = useState("demo123");
  const [err, setErr] = useState("");

  const submit = () => {
    if (!password.trim()) {
      setErr("Введите пароль (для демо подойдёт demo123)");
      return;
    }
    const u = db.users.find((x) => x.id === selected);
    if (!u) return;
    login(u.id);
    toast(`Добро пожаловать, ${u.displayName}!`);
    navigate(u.role === "STUDENT" ? "learn" : u.role === "TEACHER" ? "teacher/dashboard" : "admin/panel");
  };

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      {/* -------- левая панель: характер предмета -------- */}
      <section className="relative flex flex-col justify-between overflow-hidden bg-night px-6 py-8 text-paper sm:px-10 lg:min-h-screen lg:w-[52%] lg:px-14 lg:py-12">
        <div className="pointer-events-none absolute inset-0 opacity-[0.16]" style={{ backgroundImage: "radial-gradient(rgba(237,161,47,0.25) 1px, transparent 1.4px)", backgroundSize: "26px 26px" }} />
        <div className="relative flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-pine font-display text-base font-black text-white">Aa</span>
          <div className="font-display leading-tight">
            <p className="text-lg font-bold">Lingua<span className="text-amber">Social</span></p>
            <p className="text-[11px] text-paper/50">цифровая среда · 5–9 класс · CEFR A1–B2</p>
          </div>
        </div>

        <div className="relative my-10 lg:my-0">
          <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-night-3 bg-night-2 px-3 py-1 text-[12px] font-semibold text-paper/70">
            <span className="h-1.5 w-1.5 rounded-full bg-pine blink-dot" /> педагогическая модель из 5 блоков
          </p>
          <h1 className="font-display text-[30px] font-black leading-[1.12] sm:text-[40px] lg:text-[44px]">
            Язык, в который<br />
            <span className="text-pine">играешь</span> <span className="text-amber">вместе</span>
          </h1>
          <p className="mt-4 max-w-md text-[15px] leading-relaxed text-paper/65">
            Тандемы по зоне ближайшего развития, групповые квесты с ролями, честные рейтинги личного
            прогресса — и ни одного открытого личного сообщения: только учебная группа.
          </p>

          <div className="mt-8 grid grid-cols-3 gap-3 sm:max-w-md">
            {[
              { n: "2", t: "учебные группы" },
              { n: "12", t: "учеников в демо" },
              { n: "A2", t: "курс English Quest" },
            ].map((s, i) => (
              <div key={s.t} className={`anim-fade-up rounded-xl border border-night-3 bg-night-2/70 p-3.5 ${i === 1 ? "translate-y-2" : ""}`}>
                <p className="font-display text-2xl font-black text-amber">{s.n}</p>
                <p className="mt-0.5 text-[11px] leading-snug text-paper/55">{s.t}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="relative">
          <div className="overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
            <div className="anim-marquee flex w-max gap-3">
              {[...PHRASES, ...PHRASES].map((p, i) => (
                <span key={i} className="whitespace-nowrap rounded-full border border-night-3 bg-night-2 px-4 py-1.5 font-display text-[13px] font-medium text-paper/75">
                  {p}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* -------- правая панель: вход -------- */}
      <section className="flex flex-1 items-center justify-center px-4 py-10 sm:px-8">
        <div className="anim-fade-up w-full max-w-md">
          <div className="mb-6">
            <h2 className="font-display text-2xl font-black text-ink">Вход в среду</h2>
            <p className="mt-1.5 text-[14px] text-ink-2">
              Открытая регистрация учеников <b>отключена</b> — аккаунты детей создаёт учитель,
              с обязательным согласием законного представителя.
            </p>
          </div>

          <div className="rounded-2xl border border-line bg-card p-5 shadow-[0_24px_60px_-36px_rgba(23,38,46,0.45)]">
            <p className="mb-2.5 text-[11px] font-bold uppercase tracking-[0.14em] text-ink-3">Демо-аккаунт</p>
            <div className="mb-4 flex flex-col gap-2">
              {accounts.map((u) => (
                <button
                  key={u.id}
                  onClick={() => setSelected(u.id)}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 px-3.5 py-2.5 text-left transition-all ${
                    selected === u.id ? "border-pine bg-pine-soft/60 shadow-sm" : "border-line bg-paper hover:border-ink-3/40"
                  }`}
                >
                  <Avatar user={u} size={38} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-bold text-ink">{u.displayName}</span>
                    <span className="block text-[12px] text-ink-2">{ROLE_LABEL[u.role]}</span>
                  </span>
                  <span className={`grid h-5 w-5 place-items-center rounded-full border-2 transition ${selected === u.id ? "border-pine bg-pine text-white" : "border-line"}`}>
                    {selected === u.id && <Icon name="check" size={11} strokeWidth={3} />}
                  </span>
                </button>
              ))}
            </div>

            <label className="mb-1.5 block text-[12px] font-semibold text-ink-2">Пароль</label>
            <input className={INPUT_CLS} type="password" value={password} onChange={(e) => { setPassword(e.target.value); setErr(""); }} onKeyDown={(e) => e.key === "Enter" && submit()} />
            {err && <p className="mt-1.5 flex items-center gap-1 text-[12px] font-semibold text-coral"><Icon name="alert" size={13} /> {err}</p>}

            <Button size="lg" className="mt-4 w-full" onClick={submit}>
              Войти <Icon name="arrowRight" size={16} />
            </Button>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 border-t border-line pt-3.5 text-[11px] text-ink-3">
              <Chip tone="green">Credentials-вход</Chip>
              <Chip tone="sky">роли STUDENT·TEACHER·ADMIN</Chip>
              <Chip tone="amber">защита /teacher · /admin</Chip>
            </div>
          </div>

          <p className="mt-4 text-center text-[12px] text-ink-3">
            Данные демо-среды живут в вашем браузере. Сброс — в панели администратора.
          </p>
        </div>
      </section>
    </div>
  );
}
