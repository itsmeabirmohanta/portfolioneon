import type { ArtRecipe } from "@/components/ui/glass-folder-cards";

/**
 * One viewable thing in the lightbox.
 * - image: any image path/URL (local `/events/...` or hosted)
 * - video: a direct video file (.mp4/.webm)
 * - embed: an iframe URL (YouTube `https://www.youtube.com/embed/ID`, Vimeo player, Drive preview...)
 * - pdf:   a PDF path/URL, shown in an iframe
 */
export type MediaItem = {
  /** "link" = a themed cover card that opens `externalUrl` in a new tab (for posts that can't embed cleanly). */
  type: "image" | "video" | "embed" | "pdf" | "link";
  src: string;
  title: string;
  /** Short kind label, e.g. "Promo reel" or "Overall design". Shown on the folder file. */
  meta?: string;
  /** One line shown in the hover preview and under the title in the viewer. */
  description?: string;
  /** Still shown on the folder file / tile. Falls back to `src` for images. */
  thumbnail?: string;
  /** Embeds default to 16:9. Use "portrait" for Instagram posts/reels. */
  aspect?: "video" | "portrait";
  /**
   * Height / width of the visible media in a portrait Instagram embed (default 1.25, i.e. 4:5, which is what
   * reels and portrait posts use). A landscape photo carousel is 0.667 (3:2). Also sizes "link" cards (9:16 = 1.778).
   */
  frameRatio?: number;
  /** Original post, shown as an "Open original" link in the viewer. */
  externalUrl?: string;
};

/** Theme-matched art for folder backs: near-black glass with the site's pink accent. */
export const THEME_ART = {
  /** Black ink with hot-pink veins. */
  magenta: {
    style: "marble",
    colors: ["#050505", "#15101a", "#3a1a3a", "#0d0d0d", "#a3145f", "#ff4fa3", "#ffc2dd"],
    scale: 0.66,
    warp: 3.2,
    angle: -0.5,
    gloss: 0.5,
    veins: 0.55,
  },
  /** Cool graphite long-exposure streaks. */
  graphite: {
    style: "streak",
    colors: ["#0a0a0a", "#1c1c20", "#4a4a55", "#14141a", "#8a8a99", "#d6d6e0"],
    scale: 0.7,
    warp: 1.5,
    angle: 0.4,
    gloss: 0.3,
    veins: 0,
  },
  /** Plum into rose. */
  plum: {
    style: "marble",
    colors: ["#0a060d", "#2a1233", "#6b2f78", "#1a0f1f", "#c0407f", "#f58bb8", "#ffe3ee"],
    scale: 0.72,
    warp: 3.5,
    angle: 0.9,
    gloss: 0.45,
    veins: 0.45,
  },
} satisfies Record<string, ArtRecipe>;
