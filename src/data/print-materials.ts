import type { MediaItem } from "./media";

export type PrintPiece = {
  title: string;
  /** Small-caps label on the print: "Report", "Cover", "No. 01"... */
  kind: string;
  year: string;
  /** Print preview, shown portrait (about 3:4) and cropped to fit. */
  image: string;
  /** What the viewer opens: an image by default, or a PDF. */
  media: MediaItem;
};

export type PrintCollection = {
  slug: string;
  /** Short chip label above the folder. */
  label: string;
  /** Printed on the folder cover, in spaced capitals. */
  coverTitle: string;
  coverSubtitle: string;
  coverLine: string;
  /** Up to 4 pieces fit in a folder. Extras are ignored. */
  pieces: PrintPiece[];
};

const CREDIT = "Designed by Abir Mahanta · All rights reserved";

/**
 * One folder per document, holding its cover and three designed pages.
 * Only the design is shown (rendered page images, no full text), so the
 * content stays with its publisher and the layout work stays the focus.
 * Images live in `public/print/<slug>/p1..p4.jpg`.
 */
type DocSpec = {
  slug: string;
  label: string;
  title: string;
  kind: "Report" | "White paper" | "Print";
  year: string;
  subtitle: string;
  /** Names for pages 1-4, shown on each sheet. */
  pages: [string, string, string, string];
};

const doc = ({ slug, label, title, kind, year, subtitle, pages }: DocSpec): PrintCollection => ({
  slug,
  label,
  coverTitle: title,
  coverSubtitle: subtitle,
  coverLine: CREDIT,
  pieces: pages.map((page, i) => {
    const src = `/print/${slug}/p${i + 1}.jpg`;
    return {
      title: page,
      kind: i === 0 ? "Cover" : `Page ${i + 1}`,
      year,
      image: src,
      media: { type: "image", src, title: `${title}: ${page}`, meta: `${kind} · ${year} · ${CREDIT}` },
    } satisfies PrintPiece;
  }),
});

/**
 * ✏️ Each collection is one folder (a chip above it switches between them).
 * A folder holds 4 pieces: if you have more, split them into another collection.
 * Previews are shown portrait; landscape images get cropped on the folder
 * but open uncropped in the viewer.
 */
export const printCollections: PrintCollection[] = [
  doc({
    slug: "yashoda-ai",
    label: "Yashoda AI Impact",
    title: "Yashoda AI Impact Report",
    kind: "Report",
    year: "2026",
    subtitle: "Impact report · Layout & infographics",
    pages: ["Cover", "Reach map", "AI Squad spread", "Impact metrics"],
  }),
  doc({
    slug: "placement-report",
    label: "Placement Report",
    title: "Placement Report 2025",
    kind: "Report",
    year: "2025",
    subtitle: "Annual report · Layout & data design",
    pages: ["Cover", "Salary charts", "Highlights", "Top recruiters"],
  }),
  doc({
    slug: "ai-parliament",
    label: "AI & Parliament",
    title: "AI & Indian Parliament",
    kind: "White paper",
    year: "2026",
    subtitle: "White paper · Layout & charts",
    pages: ["Cover", "Overview", "Regional map", "Governance timeline"],
  }),
  doc({
    slug: "fsai-toolkit",
    label: "AI GRC Playbook",
    title: "AI GRC Playbook",
    kind: "White paper",
    year: "2026",
    subtitle: "Playbook · Layout & diagrams",
    pages: ["Cover", "Framework diagram", "Global frameworks", "From principles to practice"],
  }),
  doc({
    slug: "global-standards",
    label: "Global Standards",
    title: "Global Standards, Local Realities",
    kind: "White paper",
    year: "2026",
    subtitle: "Policy report · Layout & editorial design",
    pages: ["Cover", "Chapter spread", "Recommendations", "Chapter opener"],
  }),
  doc({
    slug: "weaponising-minds",
    label: "Weaponising Minds",
    title: "Weaponising Minds",
    kind: "White paper",
    year: "2026",
    subtitle: "White paper · Layout & editorial design",
    pages: ["Cover", "Section opener", "Case study", "Strategic posture"],
  }),
  doc({
    slug: "south-korea-ai",
    label: "South Korea AI",
    title: "South Korea's National AI Strategy",
    kind: "White paper",
    year: "2026",
    subtitle: "Lecture report · Layout & illustration",
    pages: ["Cover", "Executive summary", "Background", "Key highlights"],
  }),
  doc({
    slug: "innovation-passport",
    label: "Innovation Passport",
    title: "Innovation Passport 2027",
    kind: "Print",
    year: "2027",
    subtitle: "Student passport · Print & layout design",
    pages: ["Cover", "ID page", "Exclusive benefits", "Terms & QR"],
  }),
];
