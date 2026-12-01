import { describe, expect, it } from "vitest";
import { impactProject } from "@/data/impact";
import { normalizeImpact } from "@/lib/portfolio-api";

/** What /api/impact returns for the seeded row (server/db.ts toImpactPayload). */
const seededRow = JSON.parse(JSON.stringify(impactProject)) as Record<string, unknown>;

describe("normalizeImpact", () => {
  it("round-trips the seeded row", () => {
    const project = normalizeImpact([seededRow]);
    expect(project).not.toBeNull();
    expect(project?.title).toBe("Yashoda AI");
    expect(project?.stats).toHaveLength(3);
    expect(project?.roles.map((r) => r.id)).toEqual(["build", "speak"]);
    expect(project?.workshops.map((w) => w.slug)).toEqual(["chandigarh", "gndu", "lpu", "st-pauls"]);
  });

  it("keeps slides in their stored order (the collages continue across neighbouring slides)", () => {
    const project = normalizeImpact([seededRow]);
    for (const workshop of project?.workshops ?? []) {
      const numbers = workshop.slides.map((s) => Number(/(\d+)\.jpg$/.exec(s.src)?.[1]));
      expect(numbers).toEqual(numbers.map((_, i) => i + 1));
    }
  });

  it("encodes paths with spaces, and leaves already-encoded ones alone", () => {
    const project = normalizeImpact([
      {
        title: "X",
        workshops: [
          { place: "A", slides: [{ src: "/yashoda-ai/St. Pauls School/1.jpg" }, { src: "/yashoda-ai/St.%20Pauls%20School/2.jpg" }] },
        ],
      },
    ]);
    expect(project?.workshops[0].slides.map((s) => s.src)).toEqual([
      "/yashoda-ai/St.%20Pauls%20School/1.jpg",
      "/yashoda-ai/St.%20Pauls%20School/2.jpg",
    ]);
  });

  it("accepts bare path strings as slides and writes a default alt", () => {
    const project = normalizeImpact([{ title: "X", workshops: [{ place: "Hall", slides: ["/a/1.jpg", "/a/2.jpg"] }] }]);
    expect(project?.workshops[0].slides[1]).toEqual({ src: "/a/2.jpg", alt: "Hall workshop, slide 2 of 2" });
  });

  it("drops unusable entries instead of crashing", () => {
    const project = normalizeImpact([
      {
        title: "X",
        stats: [{ value: "nope", label: "bad" }, { value: 5, label: "ok" }, null],
        roles: [{ title: "" }, "junk", { id: "speak", title: "Real" }],
        workshops: [{ place: "" }, { place: "No slides", slides: [] }, { place: "Good", slides: ["/a.jpg"] }],
      },
    ]);
    expect(project?.stats).toEqual([{ value: 5, suffix: "", label: "ok" }]);
    expect(project?.roles.map((r) => r.title)).toEqual(["Real"]);
    expect(project?.workshops.map((w) => w.place)).toEqual(["Good"]);
  });

  it("returns null for an empty or unusable table, so the section hides", () => {
    expect(normalizeImpact([])).toBeNull();
    expect(normalizeImpact(null)).toBeNull();
    expect(normalizeImpact({ title: "not an array" })).toBeNull();
    expect(normalizeImpact([{ title: "   " }, 42])).toBeNull();
  });
});
