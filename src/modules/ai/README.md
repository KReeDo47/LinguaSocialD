# Модуль AI · Интеграция с DeepSeek

AI-помощник на базе DeepSeek для образовательной платформы LinguaSocial.

## Возможности

### Для учеников:
- **AI-репетитор** - помощь с заданиями, объяснение грамматики, подсказки
- **Проверка текста** - обратная связь по письменным работам
- **Помощь с грамматикой** - объяснение правил с примерами

### Для учителей:
- Генерация обратной связи для учеников
- Помощь в создании заданий
- Анализ прогресса учеников

## Настройка

### 1. Получение API ключа

1. Зарегистрируйтесь на [platform.deepseek.com](https://platform.deepseek.com/)
2. Перейдите в раздел "API Keys"
3. Создайте новый API ключ
4. Скопируйте ключ

### 2. Конфигурация

Создайте файл `.env` в корне проекта на основе `.env.example`:

```bash
cp .env.example .env
```

Отредактируйте `.env` и добавьте ваш API ключ:

```env
VITE_DEEPSEEK_API_KEY=sk-your-actual-api-key-here
VITE_DEEPSEEK_BASE_URL=https://api.deepseek.com/v1
VITE_DEEPSEEK_MODEL=deepseek-chat
```

### 3. Перезапуск dev-сервера

После добавления API ключа перезапустите dev-сервер:

```bash
npm run dev
```

## Использование

### Доступ к AI-помощнику

**Для учеников:**
- Навигация → "AI-помощник"
- Прямая ссылка: `#/student/ai-assistant`

**Для учителей:**
- Навигация → "AI-помощник"
- Прямая ссылка: `#/teacher/ai-assistant`

### Режимы работы

#### 1. AI-репетитор (tutor)
- Задавайте вопросы по любому материалу курса
- Получайте подсказки (но не готовые ответы)
- Просите объяснить сложные темы

**Примеры вопросов:**
- "Объясни разницу между Present Simple и Present Continuous"
- "Как использовать артикли a/an и the?"
- "Помоги разобраться с условными предложениями"

#### 2. Проверка текста (writing)
- Отправьте свою письменную работу
- Получите обратную связь по грамматике и стилю
- Узнайте, как улучшить текст

**Примеры:**
- "Проверь моё эссе о летних каникулах"
- "Посмотри мой диалог и исправь ошибки"

#### 3. Помощь с грамматикой (grammar)
- Задавайте вопросы по грамматике
- Получайте объяснения с примерами
- Разбирайте сложные правила

**Примеры:**
- "Когда использовать has/have?"
- "Объясни разницу между some и any"

## Архитектура

```
src/modules/ai/
├── AIService.ts          # Сервис для работы с DeepSeek API
├── AIChat.tsx            # UI компонент чата
├── AIAssistantPage.tsx   # Страница выбора режима
└── README.md             # Документация
```

### AIService.ts

Основной сервис для взаимодействия с DeepSeek API:

```typescript
// Создание экземпляра
const aiService = new AIService({
  apiKey: "your-key",
  baseUrl: "https://api.deepseek.com/v1",
  model: "deepseek-chat",
  maxTokens: 1000,
  temperature: 0.7,
});

// Отправка запроса
const response = await aiService.chat([
  { role: "system", content: "You are a helpful tutor" },
  { role: "user", content: "Explain Present Simple" },
]);

// Специализированные методы
await aiService.helpWithTask(taskDescription, studentQuestion);
await aiService.checkWriting(text, rubric);
await aiService.explainGrammar(topic, question);
await aiService.generateFeedback(studentWork, taskType);
```

### AIChat.tsx

Компонент чата с поддержкой:
- Истории сообщений
- Индикатора загрузки
- Обработки ошибок
- Различных режимов (tutor/writing/grammar)

## Безопасность

### Для несовершеннолетних пользователей

1. **Модерация контента**: AI не генерирует нежелательный контент
2. **Образовательный фокус**: AI помогает учиться, а не даёт готовые ответы
3. **Безопасные промпты**: Системные промпты ограничивают ответы AI
4. **Интеграция с moderation**: Все взаимодействия могут быть прологированы

### API ключи

**ВАЖНО:** API ключи хранятся только на клиенте (в .env файле). Для production рекомендуется:

1. Создать backend proxy для API вызовов
2. Хранить API ключи на сервере
3. Добавить rate limiting
4. Логировать все запросы к AI

## Стоимость использования

DeepSeek API имеет следующие тарифы (на момент написания):

- **deepseek-chat**: ~$0.14 за 1M токенов (вход) + $0.28 за 1M токенов (выход)
- Типичный запрос: ~500-1000 токенов = ~$0.0002-0.0004

**Пример расчёта:**
- 100 учеников × 10 запросов в день × 30 дней = 30,000 запросов
- Средняя стоимость: ~$6-12 в месяц

## Ограничения

1. **Rate limits**: DeepSeek имеет ограничения на количество запросов
2. **Длина контекста**: Максимум ~4000 токенов на запрос
3. **Языковая поддержка**: Лучше работает с английским, но понимает русский
4. **Точность**: AI может ошибаться, всегда проверяйте важные ответы

## Интеграция с другими модулями

### С модулем content
```typescript
// Помощь с заданием
const task = findTask(db, taskId);
const response = await aiService.helpWithTask(
  task.content.prompt,
  studentQuestion
);
```

### С модулем reflection
```typescript
// Проверка письменной работы
const submission = db.submissions.find(s => s.id === submissionId);
const feedback = await aiService.checkWriting(
  submission.content,
  task.content.rubric
);
```

### С модулем moderation
```typescript
// Логирование взаимодействий с AI
db.safetyLog.push({
  id: uid("sl"),
  actorId: meId,
  actionType: "CONTENT_FLAGGED",
  targetType: "AI_CHAT",
  targetId: chatSessionId,
  reason: "AI interaction logged",
  createdAt: now(),
});
```

## Будущие улучшения

1. **Контекстные подсказки**: AI учитывает текущий юнит и прогресс ученика
2. **Голосовой ввод**: Интеграция с Speech-to-Text
3. **Генерация заданий**: AI создаёт персонализированные упражнения
4. **Анализ прогресса**: AI рекомендует темы для повторения
5. **Мультиязычность**: Поддержка других языков кроме английского

## Troubleshooting

### Ошибка "API key не настроен"
- Проверьте наличие файла `.env`
- Убедитесь, что `VITE_DEEPSEEK_API_KEY` заполнен
- Перезапустите dev-сервер

### Ошибка "DeepSeek API error"
- Проверьте валидность API ключа
- Убедитесь, что на балансе есть средства
- Проверьте rate limits на platform.deepseek.com

### AI не отвечает на русском
- DeepSeek лучше работает с английским
- Попробуйте переформулировать вопрос на английском
- Используйте системные промпты на русском

## Поддержка

По вопросам интеграции AI обращайтесь к документации DeepSeek:
- [API Documentation](https://platform.deepseek.com/api-docs/)
- [Pricing](https://platform.deepseek.com/pricing)
- [Support](https://platform.deepseek.com/support)
