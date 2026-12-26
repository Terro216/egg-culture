import { sectionCard, socialImagePath, type SocialCard, type SocialLang } from "../shared/social.ts";
import { prophecyForDay, validProphecyDay } from "../features/Prophecy/data.ts";
import { parseRoadCode, roadCode } from "../features/EggRoad/seed.ts";
import { parseSeed, isDailySeed } from "../features/EggUntangle/engine.ts";
import { ACHIEVEMENTS, isAchievement, type PublicProfile } from "../features/Portal/model.ts";
import { postVisibility, type KladkaPost } from "../shared/utils/kladkaStore.ts";

export function contextualShare(section: string, lang: SocialLang, query = new URLSearchParams(), now = new Date()) {
  const base = sectionCard(section, lang);
  if (!base) throw new RangeError("Unknown social section");
  const card = { ...base }, ru = lang === "ru", params: Record<string, string> = {};
  if (section === "prophecy") {
    const day = query.get("day");
    params.day = validProphecyDay(day) ? day : now.toISOString().slice(0, 10);
    card.description = prophecyForDay(params.day, lang);
    card.detail = new Date(`${params.day}T00:00:00Z`).toLocaleDateString(ru ? "ru-RU" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
    card.title = `${base.title} · ${params.day}`;
  } else if (section === "play") {
    const road = parseRoadCode(query.get("road") ?? "");
    if (road) {
      params.road = roadCode(road);
      const mode = road.mode === "endless" ? (ru ? "Бесконечный спуск" : "Endless descent")
        : road.mode === "straight" ? (ru ? "Прямая дорога" : "Straight road")
        : road.mode === "stunt" ? (ru ? "Особая трасса" : "Special road") : `${ru ? "Уровень" : "Level"} ${road.level}`;
      card.title = `${base.title} · ${mode}`;
      card.description = ru ? "Одна трасса для вас и ваших друзей. Удержите яйцо над Пустотой и сравните рекорды." : "One road for you and your friends. Keep the egg above the Void and compare records.";
      card.detail = params.road;
      card.seed = params.road;
    }
  } else if (section === "untangle") {
    const nest = parseSeed(query.get("nest") ?? "");
    if (nest) {
      params.nest = nest.seed;
      const day = query.get("day");
      if (day && isDailySeed(nest.seed, day)) params.day = day;
      card.title = `${base.title} · ${ru ? "Уровень" : "Level"} ${nest.level}`;
      card.description = nest.mechanics === "swap"
        ? (ru ? "Хардмод: меняйте узлы местами, чтобы распутать все нити. Одна кладка — общий вызов." : "Hardmode: swap the nodes to untangle every thread. One clutch, a shared challenge.")
        : (ru ? "Перемещайте узлы, чтобы нити больше не пересекались. Отправьте эту кладку друзьям." : "Move the nodes until no threads cross. Share this clutch with your friends.");
      card.detail = params.day ? `${ru ? "Кладка дня" : "Daily clutch"} · ${params.day}` : nest.seed;
      card.seed = nest.seed;
    } else if (query.get("rules") === "swap") {
      params.rules = "swap";
      card.title += ru ? " · Хардмод" : " · Hardmode";
      card.description = ru ? "Меняйте узлы местами, чтобы распутать все нити. 24 ступени к Великому Куполу." : "Swap the nodes to untangle every thread. 24 steps to the Great Dome.";
    }
  }
  const search = new URLSearchParams(params).toString();
  return { card, params, image: socialImagePath(section, lang, params), canonicalPath: `/${lang}/${section === "home" ? "" : `${section}/`}${search ? `?${search}` : ""}` };
}

export function profileSocialCard(profile: PublicProfile, lang: SocialLang): SocialCard {
  const earned = profile.achievements.filter(isAchievement);
  const names = earned.slice(-3).map(id => ACHIEVEMENTS[id][lang === "ru" ? 0 : 1]);
  return { section: "adepts", lang, title: profile.name,
    description: names.length ? names.join(" · ") : (lang === "ru" ? "Путь в Яичной Культуре только начинается." : "The path through Egg Culture is just beginning."),
    detail: `${lang === "ru" ? "Достижения" : "Achievements"}: ${earned.length} / ${Object.keys(ACHIEVEMENTS).length}` };
}

export function publicKladkaCard(post: KladkaPost | null, lang: SocialLang): SocialCard | null {
  if (!post || post.status !== "approved" || postVisibility(post) !== "public") return null;
  return { section: "kladka", lang, title: lang === "ru" ? `Запись ${post.name}` : `An entry by ${post.name}`,
    description: post.text.trim().replace(/\s+/g, " ").slice(0, 240) || (lang === "ru" ? "Фотография в Книге Кладки." : "A photograph in the Book of the Clutch."),
    detail: new Date(post.createdAt).toLocaleDateString(lang === "ru" ? "ru-RU" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Moscow" }) };
}
