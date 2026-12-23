import type { EventEntry } from "@/data/events";
import type { ImpactProject, ImpactRole, ImpactStat, Workshop, WorkshopSlide } from "@/data/impact";
import { THEME_ART, type MediaItem } from "@/data/media";
import type { PrintCollection, PrintPiece } from "@/data/print-materials";

export type FeaturedProject = {
  id: number;
  title: string;
  description: string;
  caseStudyUrl: string;
  prototypeUrl: string;
  image: string;
};

export type GalleryItem = {
  id: number;
  title: string;
  year: string;
  image: string;
};

export type ChannelVideo = {
  id: number;
  title: string;
  description: string;
  channelName: string;
  thumbnailUrl: string;
  embedUrl: string;
};

const apiBaseUrl = import.meta.env.DEV
  ? (import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8787")
  : "";

const fetchJson = async <T>(path: string, options?: RequestInit): Promise<T> => {
  const response = await fetch(`${apiBaseUrl}${path}`, options);

  if (!response.ok) {
    throw new Error(`Request failed for ${path}`);
  }

  return (await response.json()) as T;
};

export const fetchFeaturedProjects = () => fetchJson<FeaturedProject[]>("/api/featured-projects");

export const fetchGalleryItems = () => fetchJson<GalleryItem[]>("/api/design-gallery");

export const fetchChannelVideos = () => fetchJson<ChannelVideo[]>("/api/channel-videos");

export const recordSiteVisit = (visitId: string) =>
  fetchJson<{ count: number }>("/api/site-visits", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ visitId }),
    keepalive: true,
  });

// ---------------------------------------------------------------------------
// Rows in the database are edited by hand, so anything may be missing or oddly
// shaped. These turn a raw row into something the sections can always render:
// bad fields get safe defaults, unusable entries are dropped, and a folder with
// more pieces than fit is split into extra folders.
// ---------------------------------------------------------------------------

type Raw = Record<string, unknown>;
const isRaw = (value: unknown): value is Raw => typeof value === "object" && value !== null && !Array.isArray(value);
const text = (value: unknown, fallback = "") => (typeof value === "string" ? value : value == null ? fallback : String(value));

const MEDIA_TYPES: MediaItem["type"][] = ["image", "video", "embed", "pdf", "link"];
const ART_FALLBACKS = [THEME_ART.magenta, THEME_ART.graphite, THEME_ART.plum];

const toMedia = (value: unknown): MediaItem | null => {
  if (!isRaw(value)) return null;
  const src = text(value.src).trim();
  if (!src) return null;
  const type = MEDIA_TYPES.includes(value.type as MediaItem["type"]) ? (value.type as MediaItem["type"]) : "image";
  return { ...(value as Partial<MediaItem>), type, src, title: text(value.title, "Untitled") };
};

const toArt = (value: unknown, index: number): EventEntry["art"] => {
  if (isRaw(value) && (value.style === "marble" || value.style === "streak") && Array.isArray(value.colors) && value.colors.length >= 2) {
    return value as unknown as EventEntry["art"];
  }
  return ART_FALLBACKS[index % ART_FALLBACKS.length];
};

export const normalizeEvents = (rows: unknown): EventEntry[] => {
  if (!Array.isArray(rows)) return [];
  const seen = new Set<string>();
  const events: EventEntry[] = [];
  rows.forEach((row, index) => {
    if (!isRaw(row)) return;
    const title = text(row.title).trim();
    if (!title) return;
    let slug = text(row.slug, title).trim() || title;
    if (seen.has(slug)) slug = `${slug}-${index}`;
    seen.add(slug);
    const media = (Array.isArray(row.media) ? row.media : []).map(toMedia).filter((item): item is MediaItem => item !== null);
    events.push({
      slug,
      title,
      year: text(row.year),
      description: text(row.description),
      tone: row.tone === "light" ? "light" : "dark",
      art: toArt(row.art, index),
      seed: Number.isFinite(Number(row.seed)) ? Number(row.seed) : index + 1,
      media,
    });
  });
  return events;
};

/** A folder holds this many prints; a collection with more is split into several folders. */
export const PRINTS_PER_FOLDER = 4;

const toPiece = (value: unknown): PrintPiece | null => {
  if (!isRaw(value)) return null;
  const image = text(value.image).trim();
  const media = toMedia(value.media) ?? (image ? { type: "image" as const, src: image, title: text(value.title, "Untitled") } : null);
  if (!media) return null;
  return {
    title: text(value.title, media.title),
    kind: text(value.kind),
    year: text(value.year),
    image: image || media.thumbnail || (media.type === "image" ? media.src : ""),
    media,
  };
};

export const normalizePrintCollections = (rows: unknown): PrintCollection[] => {
  if (!Array.isArray(rows)) return [];
  const seen = new Set<string>();
  const folders: PrintCollection[] = [];
  rows.forEach((row, index) => {
    if (!isRaw(row)) return;
    const pieces = (Array.isArray(row.pieces) ? row.pieces : []).map(toPiece).filter((piece): piece is PrintPiece => piece !== null && piece.image !== "");
    if (pieces.length === 0) return;
    const baseSlug = text(row.slug, `folder-${index}`).trim() || `folder-${index}`;
    const label = text(row.label, text(row.coverTitle, baseSlug));
    const parts = Math.ceil(pieces.length / PRINTS_PER_FOLDER);
    for (let part = 0; part < parts; part++) {
      let slug = part === 0 ? baseSlug : `${baseSlug}-${part + 1}`;
      while (seen.has(slug)) slug = `${slug}-x`;
      seen.add(slug);
      const suffix = parts > 1 ? ` (${part + 1}/${parts})` : "";
      folders.push({
        slug,
        label: label + suffix,
        coverTitle: text(row.coverTitle, label),
        coverSubtitle: text(row.coverSubtitle) + (parts > 1 ? ` · Part ${part + 1} of ${parts}` : ""),
        coverLine: text(row.coverLine),
        pieces: pieces.slice(part * PRINTS_PER_FOLDER, (part + 1) * PRINTS_PER_FOLDER),
      });
    }
  });
  return folders;
};

export const fetchEvents = async () => normalizeEvents(await fetchJson<unknown>("/api/events"));

export const fetchPrintCollections = async () => normalizePrintCollections(await fetchJson<unknown>("/api/print-collections"));

/** Short stable fingerprint of some data, used as a React key so a folder rebuilds when its content changes. */
export const fingerprint = (value: unknown) => {
  const json = JSON.stringify(value) ?? "";
  let hash = 5381;
  for (let i = 0; i < json.length; i++) hash = ((hash << 5) + hash + json.charCodeAt(i)) | 0;
  return (hash >>> 0).toString(36);
};

// ---------------------------------------------------------------------------
// Yashoda AI impact section. One row per project; stats, roles and workshops are JSONB.
// Slides keep the exact order stored in the row (the collages continue from one slide to the next).
// ---------------------------------------------------------------------------

const textList = (value: unknown) =>
  (Array.isArray(value) ? value : []).map((item) => text(item).trim()).filter(Boolean);

/** Stored paths may contain spaces ("/yashoda-ai/St. Pauls School/1.jpg"); already-encoded ones are left alone. */
const toImageSrc = (value: unknown) => {
  const src = text(value).trim();
  return src.includes("%") ? src : encodeURI(src);
};

const toImpactStat = (value: unknown): ImpactStat | null => {
  if (!isRaw(value)) return null;
  const amount = Number(value.value);
  const label = text(value.label).trim();
  if (!Number.isFinite(amount) || !label) return null;
  return { value: amount, suffix: text(value.suffix), label };
};

const toImpactRole = (value: unknown, index: number): ImpactRole | null => {
  if (!isRaw(value)) return null;
  const title = text(value.title).trim();
  if (!title) return null;
  const id = value.id === "speak" ? "speak" : value.id === "build" ? "build" : index % 2 === 0 ? "build" : "speak";
  return {
    id,
    index: text(value.index, String(index + 1).padStart(2, "0")),
    figure: text(value.figure),
    unit: text(value.unit),
    chip: text(value.chip, text(value.kicker)),
    kicker: text(value.kicker),
    title,
    lead: text(value.lead),
    body: text(value.body),
    quote: text(value.quote),
    tags: textList(value.tags),
    hue: text(value.hue, id === "speak" ? "195 92% 66%" : "330 100% 65%"),
  };
};

const toWorkshop = (value: unknown, index: number): Workshop | null => {
  if (!isRaw(value)) return null;
  const place = text(value.place).trim();
  const slides = (Array.isArray(value.slides) ? value.slides : [])
    .map((slide) => {
      const src = isRaw(slide) ? toImageSrc(slide.src) : toImageSrc(slide);
      return src ? { src, alt: isRaw(slide) ? text(slide.alt) : "" } : null;
    })
    .filter((slide): slide is WorkshopSlide => slide !== null)
    .map((slide, i, all) => ({ ...slide, alt: slide.alt || `${place} workshop, slide ${i + 1} of ${all.length}` }));
  if (!place || slides.length === 0) return null;
  return { slug: text(value.slug, `workshop-${index}`), place, note: text(value.note), slides };
};

/** The first usable project row, or null when the table is empty or every row is unusable. */
export const normalizeImpact = (rows: unknown): ImpactProject | null => {
  if (!Array.isArray(rows)) return null;
  for (const row of rows) {
    if (!isRaw(row)) continue;
    const roles = (Array.isArray(row.roles) ? row.roles : []).map(toImpactRole).filter((r): r is ImpactRole => r !== null);
    const workshops = (Array.isArray(row.workshops) ? row.workshops : []).map(toWorkshop).filter((w): w is Workshop => w !== null);
    const stats = (Array.isArray(row.stats) ? row.stats : []).map(toImpactStat).filter((s): s is ImpactStat => s !== null);
    const title = text(row.title).trim();
    if (!title) continue;
    return {
      slug: text(row.slug, "yashoda-ai"),
      sectionLabel: text(row.sectionLabel, "Impact project"),
      sectionAside: text(row.sectionAside),
      title,
      tagline: text(row.tagline),
      intro: text(row.intro),
      linkUrl: text(row.linkUrl),
      linkLabel: text(row.linkLabel, "Learn more"),
      logoUrl: text(row.logoUrl),
      partners: textList(row.partners),
      reachLabel: text(row.reachLabel, "Reach"),
      stats,
      roles,
      workshops,
    };
  }
  return null;
};

export const fetchImpact = async () => normalizeImpact(await fetchJson<unknown>("/api/impact"));
