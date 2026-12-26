import type { APIRoute } from "astro";
import { sectionCard } from "../../shared/social.ts";
import { contextualShare, profileSocialCard, publicKladkaCard } from "../../server/socialMetadata.ts";
import { socialRenderer, SocialRendererBusyError } from "../../server/socialRenderer.ts";
import { validProphecyDay } from "../../features/Prophecy/data.ts";
import { getPost } from "../../shared/utils/kladkaStore.ts";
import { roadRecordStore } from "../../server/roadRecords.ts";

export const prerender = false;
const cache = new Map<string, Buffer>();
const noStore = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };

export const GET: APIRoute = async ({ url }) => {
  const section = url.searchParams.get("section") ?? "home";
  const lang = url.searchParams.get("lang") ?? "ru";
  if ((lang !== "ru" && lang !== "en") || !sectionCard(section, lang)) return new Response("Not found", { status: 404, headers: noStore });
  const id = url.searchParams.get("id");
  const personal = id !== null && (section === "adepts" || section === "kladka");
  let card = contextualShare(section, lang, url.searchParams).card;
  // Always recheck current public visibility, even for an image previously rendered.
  // Cookies never grant a social crawler access to private records.
  if (personal) {
    if (!id || id.length > 100) return new Response("Not found", { status: 404, headers: noStore });
    try {
      if (section === "adepts") {
        const profile = roadRecordStore().publicProfile(id);
        if (!profile) return new Response("Not found", { status: 404, headers: noStore });
        card = profileSocialCard(profile, lang);
      } else {
        if (!/^[a-f0-9-]{1,64}$/.test(id)) return new Response("Not found", { status: 404, headers: noStore });
        const entry = publicKladkaCard(await getPost(id), lang);
        if (!entry) return new Response("Not found", { status: 404, headers: noStore });
        card = entry;
      }
    } catch { return new Response("Temporarily unavailable", { status: 503, headers: noStore }); }
  }
  const key = JSON.stringify(card);
  let png = personal ? undefined : cache.get(key);
  if (!png) {
    try { png = await socialRenderer.render(card); }
    catch (error) {
      return new Response("Temporarily unavailable", { status: error instanceof SocialRendererBusyError ? 429 : 503, headers: { ...noStore, "Retry-After": "2" } });
    }
    if (!personal) {
      if (cache.size >= 64) cache.delete(cache.keys().next().value!);
      cache.set(key, png);
    }
  }
  return new Response(new Uint8Array(png), { headers: {
    "Content-Type": "image/png",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": personal ? "private, no-store" : section === "prophecy" && !validProphecyDay(url.searchParams.get("day")) ? "public, max-age=300" : "public, max-age=86400",
  } });
};
