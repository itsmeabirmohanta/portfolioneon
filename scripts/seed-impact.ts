/**
 * Seeds ONLY the Yashoda AI impact section.
 *
 *   npm run seed:impact              write the row
 *   npm run seed:impact -- --dry-run show what would be written, change nothing
 *
 * What it touches: the `impact_projects` table (created if missing) and the single row with slug "yashoda-ai".
 * What it never touches: featured_projects, design_gallery, channel_videos, events, print_collections, or anything
 * else in the database. It does NOT call seedPortfolioTables (that one deactivates every event and video).
 *
 * The content comes from src/data/impact.ts, the same file the site uses as its offline fallback, so the database
 * and the fallback can't drift apart. Re-running is safe: it updates that one row in place.
 */
import dotenv from "dotenv";
import { impactProject } from "../src/data/impact";
import { ensureImpactTable } from "../server/db";
import { getNeonSqlClient } from "../server/neon";

dotenv.config();

const dryRun = process.argv.includes("--dry-run");

const run = async () => {
  const p = impactProject;

  if (dryRun) {
    console.log(
      `[dry run] would create impact_projects if missing and upsert slug "${p.slug}":`,
    );
    console.log(
      JSON.stringify(
        {
          title: p.title,
          stats: p.stats.length,
          roles: p.roles.map((r) => r.title),
          workshops: p.workshops.map(
            (w) =>
              `${w.place} (${w.slides.length} slides: ${w.slides.map((s) => s.src.split("/").pop()).join(", ")})`,
          ),
        },
        null,
        2,
      ),
    );
    return;
  }

  const sql = getNeonSqlClient();
  await ensureImpactTable(sql);

  await sql`
    INSERT INTO impact_projects (
      slug, section_label, section_aside, title, tagline, intro, link_url, link_label, logo_url,
      partners, reach_label, stats, roles, workshops, display_order, is_active, updated_at
    )
    VALUES (
      ${p.slug}, ${p.sectionLabel}, ${p.sectionAside}, ${p.title}, ${p.tagline}, ${p.intro}, ${p.linkUrl}, ${p.linkLabel}, ${p.logoUrl},
      ${JSON.stringify(p.partners)}::jsonb, ${p.reachLabel}, ${JSON.stringify(p.stats)}::jsonb,
      ${JSON.stringify(p.roles)}::jsonb, ${JSON.stringify(p.workshops)}::jsonb, 0, TRUE, NOW()
    )
    ON CONFLICT (slug)
    DO UPDATE SET
      section_label = EXCLUDED.section_label,
      section_aside = EXCLUDED.section_aside,
      title = EXCLUDED.title,
      tagline = EXCLUDED.tagline,
      intro = EXCLUDED.intro,
      link_url = EXCLUDED.link_url,
      link_label = EXCLUDED.link_label,
      logo_url = EXCLUDED.logo_url,
      partners = EXCLUDED.partners,
      reach_label = EXCLUDED.reach_label,
      stats = EXCLUDED.stats,
      roles = EXCLUDED.roles,
      workshops = EXCLUDED.workshops,
      is_active = TRUE,
      updated_at = NOW();
  `;

  console.log(
    `Seeded impact_projects: "${p.slug}" (${p.stats.length} stats, ${p.roles.length} roles, ${p.workshops.length} workshops).`,
  );
};

run().catch((error) => {
  console.error("Impact seed failed.", error);
  process.exit(1);
});
