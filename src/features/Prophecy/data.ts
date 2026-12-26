import type { SocialLang } from "../../shared/social.ts";

export const prophecies: { ru: string; en: string }[] = [
  {
    ru: "Сегодня стоит доверять белым партиям. Купол не подведет.",
    en: "Today, trust the white batches. The Dome will not fail you.",
  },
  {
    ru: "Не вскрывайте того, что еще не согрелось до комнатной температуры.",
    en: "Do not open what has not yet warmed to room temperature.",
  },
  {
    ru: "Меловой след на языке — знак, что день пройдет ясно.",
    en: "A chalky trace on the tongue is a sign the day will pass clearly.",
  },
  {
    ru: "Ждите нервную партию. Не судите ее строго: она проделала долгий путь.",
    en: "Expect a nervous batch. Do not judge it harshly: it has come a long way.",
  },
  {
    ru: "Ваша Вертикаль сегодня требует одного очень чистого белка.",
    en: "Your Vertical today demands one very clean white.",
  },
  {
    ru: "Заземление наступит после полудня. Плотный желток ускорит его.",
    en: "Grounding will arrive past noon. A dense yolk will hasten it.",
  },
  {
    ru: "Пустота притворится деликатностью. Не верьте.",
    en: "The Void will pose as delicacy. Do not believe it.",
  },
  {
    ru: "Слушайте халазу: она держит не только желток.",
    en: "Listen to the chalaza: it holds more than the yolk.",
  },
  {
    ru: "День для Архивного Стиля. Все выдержанное сегодня звучит глубже.",
    en: "A day for the Archive Style. All that is aged sounds deeper today.",
  },
  {
    ru: "Утренняя партия скажет больше вечерней. Встаньте раньше.",
    en: "The morning batch will say more than the evening one. Rise earlier.",
  },
  {
    ru: "Кто-то рядом посолит, не попробовав. Простите его.",
    en: "Someone near you will salt without tasting. Forgive them.",
  },
  {
    ru: "Хорошее Яй Ци сегодня приходит через тишину. Отложите телефон на время дегустации.",
    en: "Good Egg Qi arrives through silence today. Set the phone aside for the tasting.",
  },
  {
    ru: "Рыбная Тень пройдет стороной, если вы будете внимательны к прикорму.",
    en: "The Fishy Shadow will pass you by if you stay attentive to the feed.",
  },
  {
    ru: "Ледяная купель решит то, чего не решил кипяток.",
    en: "The ice bath will resolve what the boiling water could not.",
  },
  {
    ru: "Форма идеальна. Содержание питательно. Сегодня этого достаточно.",
    en: "The form is perfect. The content is nutritious. Today, that is enough.",
  },
  {
    ru: "Не считайте сегодня калории. Считайте нюансы.",
    en: "Do not count calories today. Count nuances.",
  },
];


export function validProphecyDay(day: string | null): day is string {
  if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(`${day}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === day;
}

export function prophecyForDay(day: string, lang: SocialLang) {
  if (!validProphecyDay(day)) throw new RangeError("Invalid prophecy day");
  const hash = [...day].reduce((acc, char) => (acc * 31 + char.charCodeAt(0)) % 100000, 7);
  return prophecies[hash % prophecies.length][lang];
}
