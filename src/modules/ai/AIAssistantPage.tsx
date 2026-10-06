import { useState } from "react";
import { AIChat } from "./AIChat";
import { Button, Icon, Reveal, SectionTitle } from "../../components/ui";
import { useApp } from "../../lib/store";

type AIMode = "tutor" | "writing" | "grammar" | null;

export function AIAssistantPage() {
  const { me } = useApp();
  const [activeMode, setActiveMode] = useState<AIMode>(null);

  if (!me) return null;

  const modes = [
    {
      id: "tutor" as const,
      icon: "🎓",
      title: "AI-репетитор",
      description: "Задавай вопросы по любому материалу курса. Получай подсказки и объяснения.",
      color: "bg-pine-soft text-pine-deep",
      borderColor: "border-pine",
    },
    {
      id: "writing" as const,
      icon: "✍️",
      title: "Проверка текста",
      description: "Отправь свою письменную работу и получи обратную связь по грамматике и стилю.",
      color: "bg-amber-soft text-[#8a5a10]",
      borderColor: "border-amber",
    },
    {
      id: "grammar" as const,
      icon: "📖",
      title: "Помощь с грамматикой",
      description: "Не понимаешь правило? AI объяснит грамматику простыми словами с примерами.",
      color: "bg-sky-soft text-[#275d7e]",
      borderColor: "border-sky",
    },
  ];

  if (activeMode) {
    return (
      <div className="flex h-[calc(100vh-200px)] flex-col">
        <AIChat mode={activeMode} onClose={() => setActiveMode(null)} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <SectionTitle
        kicker="AI-помощник на базе DeepSeek"
        title="Задай вопрос AI"
        right={
          <Button variant="ghost" size="sm" onClick={() => setActiveMode("tutor")}>
            <Icon name="chat" size={14} /> Начать чат
          </Button>
        }
      />

      <Reveal>
        <div className="rounded-xl border border-sky/25 bg-sky-soft/60 px-4 py-3 text-[12.5px] leading-relaxed text-[#275d7e]">
          <p className="flex items-start gap-2">
            <Icon name="shield" size={16} className="mt-0.5 shrink-0" />
            <span>
              <b>Важно:</b> AI-помощник даёт подсказки и объяснения, но не решает задания за тебя.
              Используй его как репетитора - задавай вопросы, проси объяснить сложные моменты,
              проверяй свои работы.
            </span>
          </p>
        </div>
      </Reveal>

      <div className="grid gap-4 md:grid-cols-3">
        {modes.map((mode, i) => (
          <Reveal key={mode.id} delay={i * 100}>
            <button
              onClick={() => setActiveMode(mode.id)}
              className={`card-hover flex h-full w-full cursor-pointer flex-col items-start gap-3 rounded-xl border-2 ${mode.borderColor} bg-card p-5 text-left transition-all hover:shadow-lg`}
            >
              <span className="text-4xl">{mode.icon}</span>
              <h3 className="font-display text-[16px] font-bold text-ink">{mode.title}</h3>
              <p className="flex-1 text-[13px] leading-relaxed text-ink-2">{mode.description}</p>
              <div className="flex items-center gap-1.5 text-[12px] font-bold text-pine">
                Открыть чат <Icon name="arrowRight" size={13} />
              </div>
            </button>
          </Reveal>
        ))}
      </div>

      <Reveal delay={300}>
        <div className="rounded-xl border border-line bg-card p-5">
          <h3 className="mb-3 font-display text-[15px] font-bold text-ink">
            Примеры вопросов
          </h3>
          <div className="grid gap-3 md:grid-cols-2">
            <div>
              <p className="mb-2 text-[12px] font-bold text-ink-3">🎓 AI-репетитор:</p>
              <ul className="space-y-1.5 text-[12.5px] text-ink-2">
                <li className="rounded-lg bg-paper px-3 py-2">
                  "Объясни разницу между Present Simple и Present Continuous"
                </li>
                <li className="rounded-lg bg-paper px-3 py-2">
                  "Как использовать артикли a/an и the?"
                </li>
                <li className="rounded-lg bg-paper px-3 py-2">
                  "Помоги разобраться с условными предложениями"
                </li>
              </ul>
            </div>
            <div>
              <p className="mb-2 text-[12px] font-bold text-ink-3">✍️ Проверка текста:</p>
              <ul className="space-y-1.5 text-[12.5px] text-ink-2">
                <li className="rounded-lg bg-paper px-3 py-2">
                  "Проверь моё эссе о летних каникулах"
                </li>
                <li className="rounded-lg bg-paper px-3 py-2">
                  "Посмотри мой диалог и исправь ошибки"
                </li>
                <li className="rounded-lg bg-paper px-3 py-2">
                  "Как улучшить структуру моего текста?"
                </li>
              </ul>
            </div>
          </div>
        </div>
      </Reveal>

      <Reveal delay={400}>
        <div className="rounded-xl border border-amber/30 bg-amber-soft/40 px-4 py-3 text-[12.5px] leading-relaxed text-[#8a5a10]">
          <p className="flex items-start gap-2">
            <Icon name="alert" size={16} className="mt-0.5 shrink-0" />
            <span>
              <b>Настройка API:</b> Для работы AI-помощника необходимо добавить DeepSeek API ключ в
              файл <code className="rounded bg-card px-1.5 py-0.5 font-mono text-[11px]">.env</code>{" "}
              как{" "}
              <code className="rounded bg-card px-1.5 py-0.5 font-mono text-[11px]">
                VITE_DEEPSEEK_API_KEY
              </code>
              . Получить ключ можно на{" "}
              <a
                href="https://platform.deepseek.com/"
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold underline hover:text-[#7a4d0d]"
              >
                platform.deepseek.com
              </a>
            </span>
          </p>
        </div>
      </Reveal>
    </div>
  );
}
