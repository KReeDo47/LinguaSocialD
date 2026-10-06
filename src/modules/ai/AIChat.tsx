import { useState, useRef, useEffect } from "react";
import { aiService, SYSTEM_PROMPTS } from "./AIService";
import { Avatar, Button, Icon, INPUT_CLS } from "../../components/ui";
import { useApp } from "../../lib/store";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
}

interface AIChatProps {
  mode: "tutor" | "writing" | "grammar";
  context?: string;
  onClose: () => void;
}

export function AIChat({ mode, context, onClose }: AIChatProps) {
  const { me } = useApp();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const getSystemPrompt = () => {
    switch (mode) {
      case "tutor":
        return SYSTEM_PROMPTS.tutor;
      case "writing":
        return SYSTEM_PROMPTS.writingChecker;
      case "grammar":
        return SYSTEM_PROMPTS.grammarHelper;
      default:
        return SYSTEM_PROMPTS.tutor;
    }
  };

  const getWelcomeMessage = () => {
    switch (mode) {
      case "tutor":
        return "Привет! Я твой AI-репетитор по английскому языку. Задавай вопросы, и я помогу тебе разобраться с материалом! 📚";
      case "writing":
        return "Привет! Я помогу проверить твою письменную работу и дам советы по улучшению. Отправь мне свой текст! ✍️";
      case "grammar":
        return "Привет! Я помогу тебе разобраться с грамматикой английского языка. Задавай вопросы! 📖";
      default:
        return "Привет! Чем могу помочь?";
    }
  };

  useEffect(() => {
    // Добавляем приветственное сообщение от AI
    setMessages([
      {
        id: "welcome",
        role: "assistant",
        content: getWelcomeMessage(),
        timestamp: Date.now(),
      },
    ]);
  }, [mode]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content: input.trim(),
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);
    setError(null);

    try {
      // Формируем историю сообщений для API
      const apiMessages = [
        { role: "system" as const, content: getSystemPrompt() },
        ...messages
          .filter((m) => m.id !== "welcome")
          .map((m) => ({
            role: m.role as "user" | "assistant",
            content: m.content,
          })),
        { role: "user" as const, content: userMessage.content },
      ];

      const response = await aiService.chat(apiMessages);

      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: response.content,
        timestamp: Date.now(),
      };

      setMessages((prev) => [...prev, assistantMessage]);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Произошла ошибка";
      setError(errorMessage);
      console.error("AI Chat error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const modeLabels = {
    tutor: "AI-репетитор",
    writing: "Проверка текста",
    grammar: "Помощь с грамматикой",
  };

  const modeIcons = {
    tutor: "🎓",
    writing: "✍️",
    grammar: "📖",
  };

  return (
    <div className="flex h-full flex-col rounded-xl border border-line bg-card">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-line bg-pine-soft/30 px-4 py-3">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{modeIcons[mode]}</span>
          <div>
            <h3 className="font-display text-[15px] font-bold text-ink">{modeLabels[mode]}</h3>
            <p className="text-[11px] text-ink-3">Powered by DeepSeek</p>
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={onClose}>
          <Icon name="x" size={16} />
        </Button>
      </div>

      {/* Context info */}
      {context && (
        <div className="border-b border-line bg-amber-soft/30 px-4 py-2">
          <p className="text-[11px] text-[#8a5a10]">
            <Icon name="alert" size={12} className="mr-1 inline" />
            Контекст: {context}
          </p>
        </div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="flex flex-col gap-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex gap-3 ${message.role === "user" ? "flex-row-reverse" : ""}`}
            >
              {message.role === "assistant" ? (
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-pine-soft text-lg">
                  {modeIcons[mode]}
                </div>
              ) : (
                me && <Avatar user={me} size={32} />
              )}
              <div
                className={`max-w-[70%] rounded-xl px-4 py-2.5 ${
                  message.role === "user"
                    ? "bg-pine text-white"
                    : "border border-line bg-paper text-ink"
                }`}
              >
                <p className="whitespace-pre-wrap text-[13px] leading-relaxed">{message.content}</p>
                <p
                  className={`mt-1 text-[10px] ${
                    message.role === "user" ? "text-white/60" : "text-ink-3"
                  }`}
                >
                  {new Date(message.timestamp).toLocaleTimeString("ru-RU", {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex gap-3">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-pine-soft text-lg">
                {modeIcons[mode]}
              </div>
              <div className="rounded-xl border border-line bg-paper px-4 py-2.5">
                <div className="flex gap-1">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-ink-3" style={{ animationDelay: "0ms" }}></span>
                  <span className="h-2 w-2 animate-bounce rounded-full bg-ink-3" style={{ animationDelay: "150ms" }}></span>
                  <span className="h-2 w-2 animate-bounce rounded-full bg-ink-3" style={{ animationDelay: "300ms" }}></span>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-coral/30 bg-coral-soft/50 px-4 py-3">
              <p className="text-[12px] font-semibold text-[#8f341a]">
                <Icon name="alert" size={14} className="mr-1 inline" />
                {error}
              </p>
              <p className="mt-1 text-[11px] text-[#8f341a]">
                Проверьте настройки API ключа в .env файле
              </p>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input */}
      <div className="border-t border-line bg-paper p-4">
        <div className="flex gap-2">
          <textarea
            className={`${INPUT_CLS} min-h-[60px] resize-none`}
            placeholder="Напишите сообщение..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            disabled={isLoading}
          />
          <Button onClick={handleSend} disabled={isLoading || !input.trim()} className="self-end">
            <Icon name="send" size={16} />
          </Button>
        </div>
        <p className="mt-2 text-[10px] text-ink-3">
          Enter - отправить, Shift+Enter - новая строка
        </p>
      </div>
    </div>
  );
}
