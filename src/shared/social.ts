export type SocialLang = "ru" | "en";
type Copy = { ru: [string, string]; en: [string, string] };

// Public, fixed copy only. Private account state never belongs in a section cover.
export const SOCIAL_SECTIONS: Record<string, Copy> = {
  home: { ru: ["Яичная Культура", "Терруары, стили, Яй Ци. Культура внимательного отношения к форме и содержанию."], en: ["Egg Culture", "Terroirs, styles and Egg Qi. A culture of attention to form and substance."] },
  manifesto: { ru: ["Манифест Яичной Культуры", "Против великого упрощения. За медленное открытие, точность слов и яйцо как форму опыта."], en: ["The Egg Culture Manifesto", "Against the great simplification. For slow discovery, precise words and the egg as a form of experience."] },
  guide: { ru: ["Справочник", "От скорлупы до Яй Ци: анатомия, стили, дескрипторы и язык дегустации."], en: ["The Guide", "From shell to Egg Qi: anatomy, styles, descriptors and the language of tasting."] },
  vintages: { ru: ["Винтажи", "Возраст партии, выдержка и перемены вкуса. Время как часть яичного терруара."], en: ["Vintages", "Batch age, maturation and changing flavour. Time as part of the egg terroir."] },
  tools: { ru: ["Инструментарий Адепта", "Экспозиция, Яичный Оракул, дегустационные заметки и колесо дескрипторов."], en: ["The Adept’s Instruments", "Exposure, the Egg Oracle, tasting notes and the descriptor wheel."] },
  prophecy: { ru: ["Пророчество Желтка", "Одно пророчество на весь мир. Новый день — новое слово Желтка."], en: ["Prophecy of the Yolk", "One prophecy for the whole world. A new day brings a new word from the Yolk."] },
  "tasting-sheet": { ru: ["Дегустационный лист", "Запишите партию, экспозицию, текстуру и послевкусие. Сохраните собственный след дегустации."], en: ["Tasting Sheet", "Record the batch, exposure, texture and finish. Preserve your own trace of the tasting."] },
  blog: { ru: ["Хроники Яичной Культуры", "Эссе о терруаре, текстуре и Яй Ци. Наблюдения, исследования и мировая яичная лента."], en: ["Egg Culture Chronicles", "Essays on terroir, texture and Egg Qi. Observations, studies and news from the world of eggs."] },
  events: { ru: ["Афиша Ордена", "Яичная школа, слепые дегустации и встречи культуры внимательных."], en: ["The Order’s Events", "Egg School, blind tastings and gatherings for a culture of attention."] },
  shop: { ru: ["Бутик", "Предметы церемонии: подставки, лопатки, таймеры и инструменты внимательной дегустации."], en: ["The Boutique", "Objects of the ceremony: egg cups, spoons, timers and instruments for attentive tasting."] },
  kladka: { ru: ["Книга Кладки", "Один завтрак — одна запись — один след. Партии, текстуры и наблюдения адептов."], en: ["Book of the Clutch", "One breakfast, one entry, one trace. Batches, textures and observations from the Adepts."] },
  incubator: { ru: ["Инкубатор", "Наблюдайте за формой день за днём. Внимание, терпение и путь к Великому Куполу."], en: ["The Incubator", "Observe the form day after day. Attention, patience and the path to the Great Dome."] },
  games: { ru: ["Яичные игры", "Равновесие, экспозиция и халазы. Испытания формы, рекорды и достижения."], en: ["Egg Games", "Balance, exposure and chalazae. Trials of form, records and achievements."] },
  play: { ru: ["Путь формы", "Катите яйцо по дороге над Пустотой. Уровни, бесконечный спуск и трассы для друзей."], en: ["Path of Form", "Roll an egg along the road above the Void. Levels, endless descents and roads to share."] },
  fry: { ru: ["Великая Жарка", "Проведите кладку через ворота, увеличьте её и доведите до сковороды."], en: ["The Great Fry", "Guide the clutch through the gates, grow it and bring it to the frying pan."] },
  untangle: { ru: ["Халазы судьбы", "Распутайте белковые нити. 24 ступени к Великому Куполу, кладка дня и хардмод."], en: ["Chalazae of Fate", "Untangle the albumen threads. 24 steps to the Great Dome, daily clutches and hardmode."] },
  "egg-type": { ru: ["Какое вы яйцо?", "Семь вопросов — и Компас Яй Ци укажет ваш стиль."], en: ["Which egg are you?", "Seven questions — and the Egg Qi Compass will point to your style."] },
  profile: { ru: ["Профиль адепта", "Ваши игры, достижения и путь в Яичной Культуре."], en: ["Adept Profile", "Your games, achievements and path through Egg Culture."] },
  adepts: { ru: ["Адепты Яичной Культуры", "Открытые достижения и рекорды адептов."], en: ["Adepts of Egg Culture", "Public achievements and records of the Adepts."] },
  quiz: { ru: ["Инициация", "Испытание восприятия и первый шаг на пути адепта."], en: ["Initiation", "A trial of perception and the first step on the Adept’s path."] },
  "dark-side": { ru: ["Тёмная сторона яйца", "За пределами скорлупы. Пространство для прошедших Инициацию."], en: ["The Dark Side of the Egg", "Beyond the shell. A space for those who have passed Initiation."] },
  "dark-side/fonin": { ru: ["Закрытая кладка", "Дары открываются тем, кто прошёл Инициацию."], en: ["The Sealed Clutch", "The gifts open to those who have passed Initiation."] },
  commission: { ru: ["Комиссия по форме", "Исследуйте улики, принимайте решения и ведите дело о форме."], en: ["The Form Commission", "Examine the evidence, make decisions and keep the record of form."] },
};

export type SocialCard = {
  section: string;
  lang: SocialLang;
  title: string;
  description: string;
  detail?: string;
  seed?: string;
};

export function sectionForPath(path: string): string {
  const section = path.replace(/^\/(ru|en)\/?/, "").replace(/\/$/, "") || "home";
  if (Object.hasOwn(SOCIAL_SECTIONS, section)) return section;
  const parent = section.split("/")[0];
  return Object.hasOwn(SOCIAL_SECTIONS, parent) ? parent : "home";
}

export function sectionCard(section: string, lang: SocialLang): SocialCard | null {
  if (!Object.hasOwn(SOCIAL_SECTIONS, section)) return null;
  const [title, description] = SOCIAL_SECTIONS[section][lang];
  return { section, lang, title, description };
}

export function socialImagePath(section: string, lang: SocialLang, params: Record<string, string> = {}) {
  return `/api/social-og?${new URLSearchParams({ section, lang, ...params, v: "1" })}`;
}
