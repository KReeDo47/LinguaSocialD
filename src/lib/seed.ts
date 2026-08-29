import { DAY, now } from "./logic";
import type { Course, DB, LedgerEntry, TaskResult, User } from "./types";

const T = now();
const d = (days: number, h = 10) => T - days * DAY - h * 3_600_000;

function stu(
  id: string,
  fullName: string,
  displayName: string,
  groupId: string,
  hue: number,
  activeDaysAgo: number,
): User {
  return {
    id,
    role: "STUDENT",
    fullName,
    displayName,
    hue,
    groupId,
    cefr: "A2",
    guardianConsent: true,
    lastActiveAt: d(activeDaysAgo, 3),
    createdAt: d(60),
  };
}

function L(id: string, userId: string, daysAgo: number, points: number, reason: string): LedgerEntry {
  const h = (id.split("").reduce((s, c) => s + c.charCodeAt(0), 0) % 9) + 1;
  return { id, userId, points, reason, at: d(daysAgo, h) };
}

function R(id: string, userId: string, unitId: string, taskId: string, score: number, daysAgo: number): TaskResult {
  return { id, userId, unitId, taskId, score, at: d(daysAgo, 5) };
}

/* ---------------- курс English · A2 ---------------- */
const course: Course = {
  id: "c-a2",
  title: "English Quest",
  language: "Английский",
  cefr: "A2" as const,
  units: [
    {
      id: "u1",
      title: "Знакомство",
      subtitle: "Meet & Greet",
      tasks: [
        {
          id: "u1t1",
          title: "Приветствия",
          points: 15,
          questions: [
            { id: "q1", kind: "choice", prompt: "Как поздороваться утром?", options: ["Good morning!", "Good night!", "See you later!", "Well done!"], answer: "Good morning!", hint: "morning — утро" },
            { id: "q2", kind: "fill", prompt: "Вставь: «Nice to ___ you» (приятно познакомиться)", answer: "meet", hint: "m _ _ t" },
            { id: "q3", kind: "build", prompt: "Собери вопрос: «Как тебя зовут?»", options: ["What", "your", "name", "is", "?"], answer: "What is your name ?", hint: "What is …?" },
          ],
        },
        {
          id: "u1t2",
          title: "Расскажи о себе",
          points: 15,
          questions: [
            { id: "q1", kind: "choice", prompt: "«I ___ 12 years old»", options: ["am", "is", "are", "be"], answer: "am", hint: "I → am" },
            { id: "q2", kind: "fill", prompt: "«I live ___ Moscow» (в)", answer: "in", hint: "предлог места" },
            { id: "q3", kind: "build", prompt: "Собери: «Мне нравится музыка»", options: ["I", "like", "music", "very", "much"], answer: "I like music very much", hint: "like + что-то" },
          ],
        },
        {
          id: "u1t3",
          title: "Диалог-знакомство",
          points: 20,
          questions: [
            { id: "q1", kind: "choice", prompt: "— How are you? — …", options: ["I'm fine, thanks!", "I'm ten.", "My name is Anna.", "Yes, I do."], answer: "I'm fine, thanks!", hint: "ответ о самочувствии" },
            { id: "q2", kind: "choice", prompt: "— Where are you from? — …", options: ["I'm from Russia.", "I'm reading.", "I like cats.", "See you tomorrow."], answer: "I'm from Russia.", hint: "from + страна" },
            { id: "q3", kind: "fill", prompt: "«What's your hobby?» — «My hobby is ___ (рисование)»", answer: "drawing", hint: "draw + ing" },
          ],
        },
      ],
    },
    {
      id: "u2",
      title: "Школьные дни",
      subtitle: "School Days",
      tasks: [
        {
          id: "u2t1",
          title: "Предметы",
          points: 15,
          questions: [
            { id: "q1", kind: "choice", prompt: "Математика по-английски?", options: ["Maths", "Science", "History", "Art"], answer: "Maths" },
            { id: "q2", kind: "choice", prompt: "«We have English ___ Monday»", options: ["on", "in", "at", "by"], answer: "on", hint: "on + день недели" },
            { id: "q3", kind: "fill", prompt: "«Мой любимый предмет — Science» → «My favourite ___ is Science»", answer: "subject", hint: "предмет (в школе)" },
          ],
        },
        {
          id: "u2t2",
          title: "Расписание",
          points: 15,
          questions: [
            { id: "q1", kind: "choice", prompt: "«School ___ at 8:30» (начинается)", options: ["starts", "start", "starting", "is start"], answer: "starts", hint: "he/she/it → -s" },
            { id: "q2", kind: "build", prompt: "Собери: «У меня шесть уроков каждый день»", options: ["I", "have", "six", "lessons", "every", "day"], answer: "I have six lessons every day" },
            { id: "q3", kind: "fill", prompt: "«___ do you have lunch?» — «At 12 o'clock»", answer: "When", hint: "вопрос о времени" },
          ],
        },
        {
          id: "u2t3",
          title: "Мой класс",
          points: 20,
          questions: [
            { id: "q1", kind: "choice", prompt: "«There ___ 25 students in my class»", options: ["are", "is", "am", "be"], answer: "are", hint: "students — мн. число" },
            { id: "q2", kind: "choice", prompt: "«Our classroom is ___ the second floor»", options: ["on", "in", "at", "under"], answer: "on", hint: "on the floor — на этаже" },
            { id: "q3", kind: "build", prompt: "Собери: «Мой лучший друг сидит рядом со мной»", options: ["My", "best", "friend", "sits", "next", "to", "me"], answer: "My best friend sits next to me" },
          ],
        },
      ],
    },
    {
      id: "u3",
      title: "Еда и кафе",
      subtitle: "Food & Café",
      tasks: [
        {
          id: "u3t1",
          title: "В меню",
          points: 15,
          questions: [
            { id: "q1", kind: "choice", prompt: "«I'd ___ a cup of tea, please»", options: ["like", "likes", "liking", "to like"], answer: "like", hint: "I'd like = I would like" },
            { id: "q2", kind: "choice", prompt: "Счёт в кафе — это…", options: ["the bill", "the menu", "the tip", "the order"], answer: "the bill" },
            { id: "q3", kind: "fill", prompt: "«Could I have the ___, please?» (меню)", answer: "menu", hint: "m _ n _" },
          ],
        },
        {
          id: "u3t2",
          title: "Заказываем",
          points: 15,
          questions: [
            { id: "q1", kind: "build", prompt: "Собери заказ: «Я бы хотел пиццу и сок»", options: ["I", "would", "like", "pizza", "and", "juice"], answer: "I would like pizza and juice" },
            { id: "q2", kind: "choice", prompt: "«Anything ___?» — «No, thank you»", options: ["else", "other", "more", "too"], answer: "else", hint: "что-нибудь ещё" },
            { id: "q3", kind: "fill", prompt: "«It was delicious!» переводится как «Очень ___!»", answer: "вкусно", hint: "delicious = очень вкусно" },
          ],
        },
        {
          id: "u3t3",
          title: "Любимая еда",
          points: 20,
          questions: [
            { id: "q1", kind: "choice", prompt: "«She ___ eat meat — she is vegetarian»", options: ["doesn't", "don't", "isn't", "aren't"], answer: "doesn't", hint: "she → doesn't" },
            { id: "q2", kind: "choice", prompt: "Выбери «полезную» еду:", options: ["salad", "chips", "soda", "candy"], answer: "salad" },
            { id: "q3", kind: "build", prompt: "Собери: «Я готовлю блинчики по субботам»", options: ["I", "make", "pancakes", "on", "Saturdays"], answer: "I make pancakes on Saturdays" },
          ],
        },
      ],
    },
    {
      id: "u4",
      title: "Поездка по городу",
      subtitle: "City Trip",
      tasks: [
        {
          id: "u4t1",
          title: "Транспорт",
          points: 15,
          questions: [
            { id: "q1", kind: "choice", prompt: "«I go to school ___ bus»", options: ["by", "on", "with", "in"], answer: "by", hint: "by bus — на автобусе" },
            { id: "q2", kind: "choice", prompt: "Подземка в Лондоне — это…", options: ["the Tube", "the Tram", "the Ferry", "the Taxi"], answer: "the Tube" },
            { id: "q3", kind: "fill", prompt: "«How ___ is the ticket?» (сколько стоит)", answer: "much", hint: "how much — о цене" },
          ],
        },
        {
          id: "u4t2",
          title: "Как пройти?",
          points: 15,
          questions: [
            { id: "q1", kind: "choice", prompt: "«Turn left ___ the traffic lights»", options: ["at", "in", "on", "to"], answer: "at", hint: "at the lights — у светофора" },
            { id: "q2", kind: "build", prompt: "Собери: «Музей находится напротив парка»", options: ["The", "museum", "is", "opposite", "the", "park"], answer: "The museum is opposite the park" },
            { id: "q3", kind: "fill", prompt: "«Go ___ this street» (вдоль)", answer: "along", hint: "a _ _ n g" },
          ],
        },
        {
          id: "u4t3",
          title: "Планы на выходные",
          points: 20,
          questions: [
            { id: "q1", kind: "choice", prompt: "«We ___ visit the zoo on Sunday» (собираемся)", options: ["are going to", "go to", "going to", "will going"], answer: "are going to", hint: "to be going to + V" },
            { id: "q2", kind: "choice", prompt: "«It ___ rain tomorrow — take an umbrella»", options: ["will", "is", "was", "did"], answer: "will", hint: "прогноз" },
            { id: "q3", kind: "build", prompt: "Собери: «Я собираюсь посмотреть фильм»", options: ["I", "am", "going", "to", "watch", "a", "film"], answer: "I am going to watch a film" },
          ],
        },
      ],
    },
  ],
};

/* ---------------- ledger (3 недели истории) ---------------- */
const ledger: LedgerEntry[] = [
  // Аня — устойчивый прогресс 3 недели → наставник
  L("l1", "s1", 20, 15, "Задание «Приветствия» · 100%"), L("l2", "s1", 19, 15, "Задание «Расскажи о себе» · 90%"),
  L("l3", "s1", 18, 20, "Задание «Диалог-знакомство» · 95%"), L("l4", "s1", 16, 10, "Бонус серии: 5 дней подряд"),
  L("l5", "s1", 13, 15, "Задание «Предметы» · 87%"), L("l6", "s1", 12, 5, "Peer-review текста Веры"),
  L("l7", "s1", 10, 15, "Задание «Расписание» · 80%"), L("l8", "s1", 9, 20, "Групповой квест: сценарист"),
  L("l9", "s1", 7, 15, "Задание «В меню» · 85%"), L("l10", "s1", 6, 5, "Peer-review текста Сони"),
  L("l11", "s1", 4, 20, "Задание «Заказываем» · 90%"), L("l12", "s1", 3, 10, "Бонус серии: 7 дней подряд"),
  L("l13", "s1", 2, 25, "Редакция общего письма · 3 версии"), L("l14", "s1", 1, 15, "Задание «Любимая еда» · 40%"),
  L("l15", "s1", 0, 15, "Задание «Любимая еда» · попытка 2"),
  // Тимур
  L("l16", "s2", 19, 15, "Задание «Приветствия» · 80%"), L("l17", "s2", 17, 20, "Задание «Диалог-знакомство» · 85%"),
  L("l18", "s2", 12, 15, "Задание «Предметы» · 93%"), L("l19", "s2", 8, 20, "Групповой квест: переводчик"),
  L("l20", "s2", 5, 15, "Задание «Расписание» · 75%"), L("l21", "s2", 2, 20, "Задание «В меню» · 90%"),
  L("l22", "s2", 1, 10, "Редакция общего письма"),
  // Вера
  L("l23", "s3", 15, 15, "Задание «Приветствия» · 70%"), L("l24", "s3", 11, 15, "Задание «Расскажи о себе» · 75%"),
  L("l25", "s3", 6, 15, "Задание «Предметы» · 60%"), L("l26", "s3", 3, 5, "Редакция общего письма"),
  L("l27", "s3", 1, 15, "Задание «Расписание» · 66%"),
  // Марк — давно не заходил
  L("l28", "s4", 14, 10, "Задание «Приветствия» · 45%"), L("l29", "s4", 9, 5, "Попытка «Расскажи о себе»"),
  // Соня
  L("l30", "s5", 10, 12, "Задание «Приветствия» · 60%"), L("l31", "s5", 7, 15, "Задание «Расскажи о себе» · 80%"),
  L("l32", "s5", 2, 5, "Автор текста для peer-review"),
  // Егор — низкая активность
  L("l33", "s6", 13, 8, "Задание «Приветствия» · 40%"),
  // Лиза
  L("l34", "s7", 8, 15, "Задание «Приветствия» · 90%"), L("l35", "s7", 5, 15, "Задание «Расскажи о себе» · 85%"),
  L("l36", "s7", 2, 20, "Задание «Диалог-знакомство» · 80%"), L("l37", "s7", 0, 5, "Редакция общего письма"),
  // группа 5 «Б»
  L("l38", "s8", 9, 15, "Задание «Приветствия» · 70%"), L("l39", "s8", 5, 15, "Задание «Расскажи о себе» · 75%"),
  L("l40", "s8", 0, 20, "Задание «Диалог-знакомство» · 70%"),
  L("l41", "s9", 8, 12, "Задание «Приветствия» · 55%"), L("l42", "s9", 3, 15, "Задание «Расскажи о себе» · 70%"),
  L("l43", "s10", 12, 6, "Задание «Приветствия» · 30%"),
  L("l44", "s11", 7, 18, "Задание «Приветствия» · 95%"), L("l45", "s11", 4, 20, "Задание «Расскажи о себе» · 90%"),
  L("l46", "s11", 1, 15, "Задание «Диалог-знакомство» · 85%"),
  L("l47", "s12", 6, 10, "Задание «Приветствия» · 50%"), L("l48", "s12", 5, 15, "Задание «Расскажи о себе» · 65%"),
];

/* ---------------- результаты заданий ---------------- */
const taskResults: TaskResult[] = [
  R("r1", "s1", "u1", "u1t1", 100, 20), R("r2", "s1", "u1", "u1t2", 90, 19), R("r3", "s1", "u1", "u1t3", 95, 18),
  R("r4", "s1", "u2", "u2t1", 87, 13), R("r5", "s1", "u2", "u2t2", 80, 10), R("r6", "s1", "u2", "u2t3", 75, 9),
  R("r7", "s1", "u3", "u3t1", 85, 7), R("r8", "s1", "u3", "u3t2", 90, 4), R("r9", "s1", "u3", "u3t3", 40, 1),
  R("r10", "s1", "u3", "u3t3", 45, 0),
  R("r11", "s2", "u1", "u1t1", 80, 19), R("r12", "s2", "u1", "u1t2", 75, 18), R("r13", "s2", "u1", "u1t3", 85, 17),
  R("r14", "s2", "u2", "u2t1", 93, 12), R("r15", "s2", "u2", "u2t2", 70, 6), R("r16", "s2", "u2", "u2t3", 75, 5),
  R("r17", "s2", "u3", "u3t1", 90, 2),
  R("r18", "s3", "u1", "u1t1", 70, 15), R("r19", "s3", "u1", "u1t2", 75, 11), R("r20", "s3", "u1", "u1t3", 60, 10),
  R("r21", "s3", "u2", "u2t1", 60, 6), R("r22", "s3", "u2", "u2t2", 66, 1),
  R("r23", "s4", "u1", "u1t1", 45, 14),
  R("r24", "s5", "u1", "u1t1", 60, 10), R("r25", "s5", "u1", "u1t2", 80, 7),
  R("r26", "s6", "u1", "u1t1", 40, 13),
  R("r27", "s7", "u1", "u1t1", 90, 8), R("r28", "s7", "u1", "u1t2", 85, 5), R("r29", "s7", "u1", "u1t3", 80, 2),
  R("r30", "s8", "u1", "u1t1", 70, 9), R("r31", "s8", "u1", "u1t2", 75, 5), R("r32", "s8", "u1", "u1t3", 70, 0),
  R("r33", "s9", "u1", "u1t1", 55, 8), R("r34", "s9", "u1", "u1t2", 70, 3),
  R("r35", "s10", "u1", "u1t1", 30, 12),
  R("r36", "s11", "u1", "u1t1", 95, 7), R("r37", "s11", "u1", "u1t2", 90, 4), R("r38", "s11", "u1", "u1t3", 85, 1),
  R("r39", "s12", "u1", "u1t1", 50, 6), R("r40", "s12", "u1", "u1t2", 65, 5),
];

export function buildSeed(): DB {
  const msgHiddenId = "m-hidden";
  return {
    version: 3,
    sessionId: null,
    users: [
      { id: "u-admin", role: "ADMIN", fullName: "Администратор платформы", displayName: "Админ", hue: 210, groupId: null, cefr: "B2", guardianConsent: true, lastActiveAt: d(0, 1), createdAt: d(90) },
      { id: "u-t1", role: "TEACHER", fullName: "Соколова Мария Викторовна", displayName: "Мария Викторовна", hue: 158, groupId: null, cefr: "B2", guardianConsent: true, lastActiveAt: d(0, 2), createdAt: d(80) },
      { id: "u-t2", role: "TEACHER", fullName: "Ким Дмитрий Сергеевич", displayName: "Дмитрий Сергеевич", hue: 24, groupId: null, cefr: "B2", guardianConsent: true, lastActiveAt: d(1, 4), createdAt: d(75) },
      stu("s1", "Крылова Анна Дмитриевна", "Аня", "g1", 152, 0),
      stu("s2", "Валеев Тимур Русланович", "Тимур", "g1", 208, 1),
      stu("s3", "Чистова Вера Павловна", "Вера", "g1", 320, 1),
      stu("s4", "Орлов Марк Игоревич", "Марк", "g1", 16, 9),
      stu("s5", "Литвинова София Олеговна", "Соня", "g1", 268, 2),
      stu("s6", "Савин Егор Алексеевич", "Егор", "g1", 44, 12),
      stu("s7", "Мороз Елизавета Артёмовна", "Лиза", "g1", 188, 0),
      stu("s8", "Юдин Кирилл Максимович", "Кирилл", "g2", 96, 0),
      stu("s9", "Белова Дарья Ильинична", "Даша", "g2", 288, 3),
      stu("s10", "Громов Илья Романович", "Илья", "g2", 8, 8),
      stu("s11", "Ярцева Полина Андреевна", "Полина", "g2", 130, 1),
      stu("s12", "Волков Степан Денисович", "Степан", "g2", 236, 5),
    ],
    groups: [
      { id: "g1", name: "7 «А»", teacherId: "u-t1" },
      { id: "g2", name: "5 «Б»", teacherId: "u-t2" },
    ],
    courses: [course],
    taskResults,
    ledger,
    badgeRules: [
      { id: "b1", title: "Первый шаг", description: "Набери первые 30 баллов", metric: "points", threshold: 30, hue: 152 },
      { id: "b2", title: "Спринтер слов", description: "150 баллов за задания и квесты", metric: "points", threshold: 150, hue: 208 },
      { id: "b3", title: "Архитектор", description: "300 баллов — серьёзный уровень", metric: "points", threshold: 300, hue: 268 },
      { id: "b4", title: "Двигатель тандема", description: "Проведи 2 peer-review для партнёра", metric: "reviewsGiven", threshold: 2, hue: 24 },
      { id: "b5", title: "Герой квеста", description: "Выполни роль в групповом квесте", metric: "questsDone", threshold: 1, hue: 96 },
      { id: "b6", title: "Серия ×5", description: "Занимайся 5 дней подряд", metric: "streak", threshold: 5, hue: 320 },
      { id: "b7", title: "Рефлектор", description: "5 записей в дневнике прогресса", metric: "reflections", threshold: 5, hue: 188 },
    ],
    tandems: [
      { id: "t1", groupId: "g1", strongId: "s1", weakId: "s6", createdAt: d(12) },
      { id: "t2", groupId: "g1", strongId: "s2", weakId: "s4", createdAt: d(12) },
      { id: "t3", groupId: "g1", strongId: "s7", weakId: "s5", createdAt: d(12) },
      { id: "t4", groupId: "g2", strongId: "s11", weakId: "s10", createdAt: d(10) },
      { id: "t5", groupId: "g2", strongId: "s8", weakId: "s12", createdAt: d(10) },
    ],
    quests: [
      {
        id: "q1", groupId: "g1", title: "Диалог в кафе", bonus: 20, status: "open",
        description: "Поставьте сценку «Заказ в кафе» на английском и запишите её для группы.",
        roles: [
          { name: "Сценарист", takenBy: "s1", done: true },
          { name: "Переводчик", takenBy: "s2", done: true },
          { name: "Актёр-официант", takenBy: null, done: false },
          { name: "Редактор видео", takenBy: null, done: false },
        ],
        contributions: ["s1", "s2"],
      },
      {
        id: "q2", groupId: "g1", title: "Карта школьного двора", bonus: 20, status: "open",
        description: "Нарисуйте карту и опишите её на английском: где что находится (opposite, next to, between).",
        roles: [
          { name: "Картограф", takenBy: "s7", done: false },
          { name: "Гид", takenBy: null, done: false },
          { name: "Летописец", takenBy: null, done: false },
        ],
        contributions: [],
      },
      {
        id: "q3", groupId: "g2", title: "Видеооткрытка «Моя школа»", bonus: 25, status: "open",
        description: "Снимите короткую видеооткрытку о школе для англоязычных сверстников.",
        roles: [
          { name: "Режиссёр", takenBy: "s11", done: false },
          { name: "Спикер", takenBy: null, done: false },
          { name: "Субтитры", takenBy: null, done: false },
        ],
        contributions: [],
      },
    ],
    docRevisions: [
      { id: "d1", groupId: "g1", authorId: "s1", at: d(4, 6), text: "Dear friends from London!\nHello! We are students from Russia. We like English." },
      { id: "d2", groupId: "g1", authorId: "s2", at: d(2, 5), text: "Dear friends from London!\nHello! We are students from Russia, from school №17. We like English and football.\nWhat do you like?" },
      { id: "d3", groupId: "g1", authorId: "s7", at: d(0, 4), text: "Dear friends from London!\nHello! We are students from Russia, from school №17. We are in the 7th form.\nWe like English, football and pancakes! What do you like? Write to us!\n— Anya, Timur, Vera, Liza and friends" },
      { id: "d4", groupId: "g2", authorId: "s11", at: d(1, 3), text: "Hi! Our school is big and green. We have a nice garden." },
    ],
    peerTexts: [
      {
        id: "p1", groupId: "g1", authorId: "s5", at: d(2, 2), title: "My favourite café",
        text: "My favourite café is «Keks». I go there with my mum on Sundays. I like hot chocolate and cheesecake. The waiters are friendly.",
        reviews: [
          { reviewerId: "s1", at: d(1, 6), comment: "Отличный текст! Добавь пару слов о том, что ты там делаешь, кроме еды.", scores: [{ criteria: "Идея", value: 3 }, { criteria: "Словарь", value: 2 }, { criteria: "Грамматика", value: 3 }, { criteria: "Аккуратность", value: 3 }] },
        ],
      },
      {
        id: "p2", groupId: "g1", authorId: "s3", at: d(1, 2), title: "My school day",
        text: "I get up at seven. I have six lesson every day. My favourite subject is Art because I likes drawing.",
        reviews: [],
      },
      {
        id: "p3", groupId: "g2", authorId: "s9", at: d(3, 5), title: "About me",
        text: "Hello! My name is Dasha. I am eleven. I like cats and music. I can play the guitar.",
        reviews: [],
      },
    ],
    messages: [
      { id: "m1", groupId: "g1", authorId: "s1", at: d(1, 8), text: "Hi everyone! Кто уже прошёл юнит «Еда и кафе»? 🍩", hidden: false, autoHidden: false },
      { id: "m2", groupId: "g1", authorId: "s2", at: d(1, 7), text: "I did! The second task is fun — попробуйте собрать заказ пиццы 😄", hidden: false, autoHidden: false },
      { id: "m3", groupId: "g1", authorId: "s3", at: d(1, 6), text: "Ребят, объясните, пожалуйста, когда ставится «on», а когда «in»?", hidden: false, autoHidden: false },
      { id: "m4", groupId: "g1", authorId: "s1", at: d(1, 5), text: "Вера, on — с днями недели (on Monday), in — с частями дня (in the morning). Tomorrow объясню в тандеме!", hidden: false, autoHidden: false },
      { id: "m5", groupId: "g2", authorId: "s11", at: d(0, 9), text: "Good morning! Кто готов взять роль спикера в квесте?", hidden: false, autoHidden: false },
      { id: msgHiddenId, groupId: "g1", authorId: "s6", at: d(0, 6), text: "опять эти задания, глупый бот, не буду делать", hidden: true, autoHidden: true },
    ],
    queue: [
      { id: "q-1", messageId: msgHiddenId, reason: "Стоп-слово: «глупый»", status: "pending", at: d(0, 6) },
    ],
    safetyLog: [
      { id: "sl1", actorId: "system", action: "AUTO_HIDE", target: "сообщение в чате 7 «А»", reason: "Сработал фильтр стоп-слов («глупый»)", at: d(0, 6) },
      { id: "sl2", actorId: "u-t1", action: "CREATE_USER", target: "Литвинова София Олеговна", reason: "Создан аккаунт ученика, согласие законного представителя получено", at: d(30, 4) },
      { id: "sl3", actorId: "u-t1", action: "REMIX_TANDEMS", target: "группа 7 «А»", reason: "Перераспределение пар по ZPD", at: d(12, 3) },
    ],
    reflections: [
      { id: "rf1", userId: "s1", type: "learned", at: d(1, 2), text: "Узнала, как вежливо заказать еду: «I'd like…» и «Could I have…». Ещё помогала Вере с временами." },
      { id: "rf2", userId: "s1", type: "hard", at: d(1, 2), text: "Путаю «some» и «any» в вопросах. Надо потренироваться." },
      { id: "rf3", userId: "s2", type: "learned", at: d(2, 4), text: "Выучил 10 новых слов по теме «Кафе». В квесте был переводчиком — оказалось сложно, но круто." },
      { id: "rf4", userId: "s3", type: "improve", at: d(3, 5), text: "Хочу писать короче и проще: сначала главное, потом детали." },
      { id: "rf5", userId: "s7", type: "learned", at: d(0, 3), text: "Дописали общее письмо в Лондон! Я добавила концовку и подписи всех ребят." },
      { id: "rf6", userId: "s11", type: "learned", at: d(1, 4), text: "Научилась говорить «opposite» и «between» — описывала нашу школу для видеооткрытки." },
    ],
    checklists: [
      { userId: "s1", updatedAt: d(1, 1), items: { cd1: 2, cd2: 2, cd3: 1, cd4: 2, cd5: 1, cd6: 0 } },
      { userId: "s2", updatedAt: d(2, 2), items: { cd1: 2, cd2: 1, cd3: 1, cd4: 0, cd5: 1, cd6: 1 } },
      { userId: "s3", updatedAt: d(3, 3), items: { cd1: 1, cd2: 1, cd3: 0, cd4: 1, cd5: 0, cd6: 0 } },
    ],
    canDoList: [
      { id: "cd1", text: "Я могу представиться и рассказать о себе", cefr: "A1" },
      { id: "cd2", text: "Я могу заказать еду в кафе", cefr: "A2" },
      { id: "cd3", text: "Я могу описать свой обычный день", cefr: "A2" },
      { id: "cd4", text: "Я могу написать короткое сообщение другу", cefr: "A2" },
      { id: "cd5", text: "Я понимаю простые объявления и вывески", cefr: "A2" },
      { id: "cd6", text: "Я могу спросить и понять дорогу", cefr: "A2" },
    ],
    stopwords: ["дурак", "идиот", "глупый", "ненавижу", "тупой", "заткнись", "отстой", "лох"],
  };
}
