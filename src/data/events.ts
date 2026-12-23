import { THEME_ART, type MediaItem } from "./media";
import type { ArtRecipe } from "@/components/ui/glass-folder-cards";

export type EventEntry = {
  slug: string;
  title: string;
  year: string;
  /** One line shown in the viewer under the title. */
  description: string;
  /** Glass tone for the folder. */
  tone: "light" | "dark";
  /** Art on the back panel of the folder. */
  art: ArtRecipe;
  /** Different arrangement of the same art recipe. */
  seed: number;
  /** Order of the viewer. The folder fans out the last 5 files, so keep the best ones at the end. */
  media: MediaItem[];
};

/**
 * ✏️ EVENT CONTENT — edit freely.
 *
 * To add real media:
 *   1. Drop images in `public/events/<event-slug>/` and reference them as
 *      `/events/<event-slug>/photo-1.jpg`, or
 *   2. Use hosted links. For YouTube use the *embed* form:
 *      { type: "embed", src: "https://www.youtube.com/embed/VIDEO_ID", title: "..." }
 *
 * Media for each event lives in `public/events/<event-slug>/`.
 */
export const events: EventEntry[] = [
  {
    slug: "cognitia-2026",
    title: "COGNITIA 2026",
    year: "2026",
    description: "LPU's Interschool Techfest, 10–12 March: the overall design and the promo reels.",
    tone: "dark",
    art: THEME_ART.magenta,
    seed: 4,
    // Instagram posts embed through `https://www.instagram.com/p/<CODE>/embed`.
    // They are portrait, so `aspect: "portrait"`. `thumbnail` is the cover frame shown on the
    // folder file and in the hover preview (9:16 images in public/events/cognitia-2026/).
    // Keep `title` short (about 18 characters) so it fits on the folder file.
    media: [
      {
        type: "embed",
        aspect: "portrait",
        src: "https://www.instagram.com/p/DWtJV-Kjxc_/embed",
        externalUrl: "https://www.instagram.com/p/DWtJV-Kjxc_/",
        thumbnail: "/events/cognitia-2026/overall-design.jpg",
        title: "Throne of Innovation",
        meta: "Overall design",
        description: "Three days, 26 schools, 18 competitions: the full design behind the techfest.",
      },
      {
        type: "embed",
        aspect: "portrait",
        src: "https://www.instagram.com/p/DUcvHRQD0CI/embed",
        externalUrl: "https://www.instagram.com/p/DUcvHRQD0CI/",
        thumbnail: "/events/cognitia-2026/throne-awaits.jpg",
        title: "The Throne Awaits",
        meta: "Promo reel",
        description: "The launch teaser: where ideas rise and innovation claims the throne.",
      },
      {
        type: "embed",
        aspect: "portrait",
        src: "https://www.instagram.com/p/DVQo4TgDyj3/embed",
        externalUrl: "https://www.instagram.com/p/DVQo4TgDyj3/",
        thumbnail: "/events/cognitia-2026/arena-ready.jpg",
        title: "The Arena Is Ready",
        meta: "Promo reel",
        description: "The challenge is set: which school will claim the Throne of Innovation?",
      },
      {
        type: "embed",
        aspect: "portrait",
        src: "https://www.instagram.com/p/DVgJx-ZD3NN/embed",
        externalUrl: "https://www.instagram.com/p/DVgJx-ZD3NN/",
        thumbnail: "/events/cognitia-2026/one-throne.jpg",
        title: "One Throne",
        meta: "Promo reel",
        description: "26 schools, 18 arenas, 10–12 March. Only one throne will be claimed.",
      },
    ],
  },
  {
    slug: "gear-up-season-5",
    title: "Gear Up Season 5",
    year: "2026",
    description: "Smart India Hackathon's internal gateway: from my design desk to the floor.",
    tone: "dark",
    art: THEME_ART.graphite,
    seed: 9,
    // First file is the design side (a local image; the viewer opens the full-size PNG while the
    // folder uses a light thumbnail). The rest are Instagram posts of the event on the ground.
    media: [
      {
        type: "image",
        src: "/events/gearup-s5/Howitlooksonmypc.webp",
        thumbnail: "/events/gearup-s5/design-desk-thumb.jpg",
        title: "On My Screen",
        meta: "Design desk",
        description: "Flexes, standees and branding as artboards, as they look while I design.",
      },
      {
        type: "embed",
        aspect: "portrait",
        src: "https://www.instagram.com/p/Ddavx30vjmR/embed",
        externalUrl: "https://www.instagram.com/p/Ddavx30vjmR/",
        thumbnail: "/events/gearup-s5/real-life-3.jpg",
        title: "The Journey Begins",
        meta: "In real life",
        description: "The grand inauguration of LPU's gateway to Smart India Hackathon.",
      },
      {
        type: "embed",
        aspect: "portrait",
        src: "https://www.instagram.com/p/DdJcynePuOB/embed",
        externalUrl: "https://www.instagram.com/p/DdJcynePuOB/",
        thumbnail: "/events/gearup-s5/real-life-1.jpg",
        title: "Batch 1 Concluded",
        meta: "In real life",
        description: "36 hours of architecture breakdowns and live prototype defences.",
      },
      {
        type: "embed",
        aspect: "portrait",
        src: "https://www.instagram.com/p/DdWKpkVyZnW/embed",
        externalUrl: "https://www.instagram.com/p/DdWKpkVyZnW/",
        thumbnail: "/events/gearup-s5/real-life-2.jpg",
        title: "Toward the Finale",
        meta: "In real life",
        description: "Batch 2 under pressure, one more step toward the Grand Finale.",
      },
    ],
  },
  {
    slug: "techsprint-4",
    title: "TechSprint 4.0",
    year: "2026",
    description: "The Wizarding Age of Innovation: LPU's inter-school tech competition.",
    tone: "dark",
    art: THEME_ART.plum,
    seed: 15,
    // Same pattern as the other events: the design desk first (full-size PNG in the viewer, light
    // thumbnail on the folder), then the event on the ground. `frameRatio` sets the shape of each
    // Instagram frame: 3:2 for the landscape photo carousels, 4:5 (the default) for portrait posts.
    media: [
      {
        type: "image",
        src: "/events/techsprint-4.0/howitlookedonmypc.webp",
        thumbnail: "/events/techsprint-4.0/design-desk-thumb.jpg",
        title: "On My Screen",
        meta: "Design desk",
        description: "Event branding as artboards, as it looks on my PC while I design.",
      },
      {
        type: "embed",
        aspect: "portrait",
        src: "https://www.instagram.com/p/DfrduOSiDxH/embed",
        frameRatio: 0.667, // landscape photo carousel (3:2)
        externalUrl: "https://www.instagram.com/p/DfrduOSiDxH/",
        thumbnail: "/events/techsprint-4.0/real-life-1.jpg",
        title: "The Wizarding Age",
        meta: "In real life",
        description: "The grand inauguration at Baldev Raj Mittal UniPolis, LPU.",
      },
      {
        // Instagram's embed for this video lays its footer ("View more on Instagram") across the middle of
        // the picture, which we can't crop away. So it gets a cover card that opens the post instead.
        type: "link",
        src: "https://www.instagram.com/p/Df1UYr_s0ol/",
        externalUrl: "https://www.instagram.com/p/Df1UYr_s0ol/",
        frameRatio: 1.778, // 9:16 cover
        thumbnail: "/events/techsprint-4.0/real-life-3.jpg",
        title: "Inauguration Film",
        meta: "In real life",
        description: "Where magic meets innovation: the opening of TechSprint 4.0.",
      },
      {
        type: "embed",
        aspect: "portrait",
        src: "https://www.instagram.com/p/DfuA5EDgPQB/embed",
        externalUrl: "https://www.instagram.com/p/DfuA5EDgPQB/",
        thumbnail: "/events/techsprint-4.0/real-life-2.jpg",
        title: "Photo Recap",
        meta: "In real life",
        description: "Ideas, teamwork and challenges from the inter-school competition.",
      },
      {
        type: "embed",
        aspect: "portrait",
        src: "https://www.instagram.com/p/DfuJMv0D4nm/embed",
        frameRatio: 0.667, // landscape photo carousel (3:2)
        externalUrl: "https://www.instagram.com/p/DfuJMv0D4nm/",
        thumbnail: "/events/techsprint-4.0/real-life-4.jpg",
        title: "Magical Conclusion",
        meta: "In real life",
        description: "Congratulations to the winners and to every participant.",
      },
    ],
  },
];
