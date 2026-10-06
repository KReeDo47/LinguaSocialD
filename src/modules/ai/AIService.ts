/* ============================================================
   Модуль AI · интеграция с DeepSeek API
   ============================================================ */

export interface AIConfig {
  apiKey: string;
  baseUrl: string;
  model: string;
  maxTokens: number;
  temperature: number;
}

export interface AIMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface AIResponse {
  id: string;
  content: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

/**
 * Конфигурация по умолчанию для DeepSeek API
 * В production должно загружаться из переменных окружения
 */
export const DEFAULT_AI_CONFIG: AIConfig = {
  apiKey: import.meta.env.VITE_DEEPSEEK_API_KEY || "",
  baseUrl: import.meta.env.VITE_DEEPSEEK_BASE_URL || "https://api.deepseek.com/v1",
  model: import.meta.env.VITE_DEEPSEEK_MODEL || "deepseek-chat",
  maxTokens: 1000,
  temperature: 0.7,
};

/**
 * Системные промпты для разных ролей AI
 */
export const SYSTEM_PROMPTS = {
  tutor: `Ты - дружелюбный AI-репетитор по английскому языку для школьников 10-15 лет. 
Твоя задача - помогать ученикам понимать материал, но НЕ давать готовые ответы.
- Отвечай на вопросы по грамматике и лексике
- Давай подсказки, но не решай задания за ученика
- Объясняй ошибки простым языком
- Используй примеры из контекста ученика
- Будь терпеливым и поддерживающим
- Отвечай на русском, но приводи примеры на английском`,

  writingChecker: `Ты - AI-помощник для проверки письменных работ на английском языке.
Твоя задача - давать конструктивную обратную связь:
- Укажи на грамматические ошибки
- Предложи улучшения в структуре текста
- Отметь сильные стороны работы
- Дай конкретные рекомендации по улучшению
- Будь дружелюбным и поддерживающим
- Отвечай на русском языке`,

  grammarHelper: `Ты - AI-помощник по грамматике английского языка.
Твоя задача - объяснять грамматические правила:
- Объясняй правила простым языком
- Приводи примеры использования
- Сравнивай с русской грамматикой где уместно
- Отвечай на вопросы учеников
- Будь терпеливым и дружелюбным
- Отвечай на русском языке с примерами на английском`,
};

/**
 * Сервис для работы с DeepSeek API
 */
export class AIService {
  private config: AIConfig;

  constructor(config: Partial<AIConfig> = {}) {
    this.config = { ...DEFAULT_AI_CONFIG, ...config };
  }

  /**
   * Отправка запроса к DeepSeek API
   */
  async chat(messages: AIMessage[]): Promise<AIResponse> {
    if (!this.config.apiKey) {
      throw new Error("DeepSeek API key не настроен. Добавьте DEEPSEEK_API_KEY в переменные окружения.");
    }

    try {
      const response = await fetch(`${this.config.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.config.apiKey}`,
        },
        body: JSON.stringify({
          model: this.config.model,
          messages,
          max_tokens: this.config.maxTokens,
          temperature: this.config.temperature,
        }),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(`DeepSeek API error: ${error.message || response.statusText}`);
      }

      const data = await response.json();

      return {
        id: data.id,
        content: data.choices[0]?.message?.content || "",
        usage: data.usage && {
          promptTokens: data.usage.prompt_tokens,
          completionTokens: data.usage.completion_tokens,
          totalTokens: data.usage.total_tokens,
        },
      };
    } catch (error) {
      console.error("AI Service error:", error);
      throw error;
    }
  }

  /**
   * Помощь с заданием - даёт подсказки, но не решает за ученика
   */
  async helpWithTask(taskDescription: string, studentQuestion: string): Promise<AIResponse> {
    const messages: AIMessage[] = [
      { role: "system", content: SYSTEM_PROMPTS.tutor },
      {
        role: "user",
        content: `Задание: ${taskDescription}\n\nВопрос ученика: ${studentQuestion}\n\nДай подсказку, но не решай задание полностью.`,
      },
    ];

    return this.chat(messages);
  }

  /**
   * Проверка письменной работы
   */
  async checkWriting(text: string, rubric?: string[]): Promise<AIResponse> {
    const rubricText = rubric ? `\n\nКритерии оценки:\n${rubric.map((r) => `- ${r}`).join("\n")}` : "";
    const messages: AIMessage[] = [
      { role: "system", content: SYSTEM_PROMPTS.writingChecker },
      {
        role: "user",
        content: `Проверь следующую работу на английском языке:${rubricText}\n\nТекст работы:\n${text}`,
      },
    ];

    return this.chat(messages);
  }

  /**
   * Объяснение грамматического правила
   */
  async explainGrammar(topic: string, question: string): Promise<AIResponse> {
    const messages: AIMessage[] = [
      { role: "system", content: SYSTEM_PROMPTS.grammarHelper },
      {
        role: "user",
        content: `Тема: ${topic}\n\nВопрос: ${question}\n\nОбъясни правило с примерами.`,
      },
    ];

    return this.chat(messages);
  }

  /**
   * Генерация обратной связи для учителя
   */
  async generateFeedback(studentWork: string, taskType: string): Promise<AIResponse> {
    const messages: AIMessage[] = [
      {
        role: "system",
        content: `Ты - AI-помощник учителя. Твоя задача - помочь составить конструктивную обратную связь для ученика.
- Отметь сильные стороны работы
- Укажи на области для улучшения
- Дай конкретные рекомендации
- Будь поддерживающим и мотивирующим
- Отвечай на русском языке`,
      },
      {
        role: "user",
        content: `Тип задания: ${taskType}\n\nРабота ученика:\n${studentWork}\n\nСоставь обратную связь для ученика.`,
      },
    ];

    return this.chat(messages);
  }
}

/**
 * Синглтон экземпляр сервиса
 */
export const aiService = new AIService();
