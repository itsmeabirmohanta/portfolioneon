/**
 * Yashoda AI impact section.
 *
 * This file is the bundled fallback AND the single source for `scripts/seed-impact.ts`, so what the seed writes
 * to the database is exactly what is shown here. At runtime the section reads the database (/api/impact) and
 * only falls back to this when the request fails.
 *
 * Slide order matters: the collages continue across neighbouring slides, so each workshop lists its slides
 * explicitly, in the order of the numbered files in /public/yashoda-ai.
 */

export type ImpactStat = { value: number; suffix: string; label: string };

export type ImpactRole = {
  id: "build" | "speak";
  index: string;
  /** Big figure + unit shown as the role's duration. */
  figure: string;
  unit: string;
  /** Short label on the hero's role chip, e.g. "Built it". */
  chip: string;
  kicker: string;
  title: string;
  /** Opening line, set larger. */
  lead: string;
  body: string;
  /** Closing line, set as a pull-quote. */
  quote: string;
  tags: string[];
  /** HSL triplet ("H S% L%") used to tint the card. */
  hue: string;
};

export type WorkshopSlide = { src: string; alt: string };

export type Workshop = {
  slug: string;
  place: string;
  note: string;
  /** In display order. */
  slides: WorkshopSlide[];
};

export type ImpactProject = {
  slug: string;
  /** Section heading and the small hint on its right. */
  sectionLabel: string;
  sectionAside: string;
  /** Used as the accessible heading, since the logo carries the visible wordmark. */
  title: string;
  tagline: string;
  intro: string;
  linkUrl: string;
  linkLabel: string;
  logoUrl: string;
  partners: string[];
  reachLabel: string;
  stats: ImpactStat[];
  roles: ImpactRole[];
  workshops: Workshop[];
};

const slides = (
  folder: string,
  count: number,
  place: string,
): WorkshopSlide[] =>
  Array.from({ length: count }, (_, i) => ({
    src: `/yashoda-ai/${folder}/${i + 1}.jpg`,
    alt: `${place} workshop, slide ${i + 1} of ${count}`,
  }));

export const impactProject: ImpactProject = {
  slug: "yashoda-ai",
  sectionLabel: "Impact project",
  sectionAside: "Yashoda AI Mission",
  title: "Yashoda AI",
  tagline: "India's first national AI literacy movement for women",
  intro:
    "I was part of it twice over: first as the designer and developer who built how it looks and works, then as the voice in the room explaining why it matters.",
  linkUrl: "https://yashoda.ai/",
  linkLabel: "Visit yashoda.ai",
  logoUrl: "/yashoda-ai/logo.png",
  partners: ["National Commission for Women", "Future Shift Labs"],
  reachLabel: "Programme-wide reach",
  stats: [
    { value: 16, suffix: "+", label: "States covered" },
    { value: 9000, suffix: "+", label: "Women trained" },
    { value: 35, suffix: "+", label: "Cities covered" },
  ],
  roles: [
    {
      id: "build",
      index: "01",
      figure: "9",
      unit: "months",
      chip: "Built it",
      kicker: "Designer + developer",
      title: "Building the program itself",
      lead: "While I was still teaching AI safety in classrooms, Yashoda AI handed me a very different kind of responsibility: build the technology and the visual language that would carry the program itself.",
      body: "For nine months I sat at the intersection of two roles that rarely share a desk, technical architect and multimedia designer. I drove the end-to-end development of the program's digital presence (mobile apps, web platforms, interactive learning tools) while also designing the certificates, creatives and presentations that represented Yashoda AI to the outside world.",
      quote:
        "Good technology and good design aren't separate disciplines. They're the same job wearing different clothes.",
      tags: [
        "Mobile apps",
        "Web platforms",
        "Learning tools",
        "Certificates",
        "Creatives",
        "Presentations",
      ],
      hue: "330 100% 65%",
    },
    {
      id: "speak",
      index: "02",
      figure: "7",
      unit: "months",
      chip: "Spoke for it",
      kicker: "Speaker + workshop organiser",
      title: "Explaining what's being built",
      lead: "Somewhere between designing presentations and running technical systems, I found myself in front of classrooms and training halls with a bigger question: how do we talk to young people, and the people who govern them, about AI before it starts making decisions for them?",
      body: "Over seven months we ran workshops for students and government officials across India, with a deliberate focus on reaching girls who are so often left out of these rooms. The goal: make dense, intimidating technology feel human, understandable, and something people can question instead of just trust.",
      quote:
        "Public speaking wasn't something I trained for. I learned it in the room, adjusting the story for seventeen-year-olds and for serving police officers alike.",
      tags: [
        "Students",
        "Government officials",
        "Girls in tech",
        "AI safety",
        "Public speaking",
      ],
      hue: "195 92% 66%",
    },
  ],
  workshops: [
    {
      slug: "chandigarh",
      place: "Chandigarh University",
      note: "Guest of Honour session for students",
      slides: slides("Chandigarh", 6, "Chandigarh University"),
    },
    {
      slug: "gndu",
      place: "Guru Nanak Dev University",
      note: "Yashoda AI with faculty and students",
      slides: slides(
        "Guru Nanak Dev University",
        6,
        "Guru Nanak Dev University",
      ),
    },
    {
      slug: "lpu",
      place: "Lovely Professional University",
      note: "Yashoda AI × AI Squad, 28 November 2025",
      slides: slides("Lpu", 4, "Lovely Professional University"),
    },
    {
      slug: "st-pauls",
      place: "St. Paul's School",
      note: "Back at my childhood school",
      slides: slides("St. Pauls School", 3, "St. Paul's School"),
    },
  ],
};
