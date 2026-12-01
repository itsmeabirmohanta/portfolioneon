import type { Handler } from "@netlify/functions";
import { neon } from "@neondatabase/serverless";
import { secureJsonHandler } from "./_lib/security";

export const handler: Handler = secureJsonHandler(
  {
    methods: ["GET", "OPTIONS"],
    rateLimit: {
      key: "impact",
      max: 120,
      windowMs: 60_000,
    },
  },
  async () => {
    const connectionString = process.env.DATABASE_URL;

    if (!connectionString) {
      return {
        statusCode: 500,
        body: { message: "DATABASE_URL is not configured" },
      };
    }

    try {
      const sql = neon(connectionString);
      const rows = await sql`
        SELECT slug, section_label, section_aside, title, tagline, intro, link_url, link_label, logo_url,
               partners, reach_label, stats, roles, workshops
        FROM impact_projects
        WHERE is_active = TRUE
        ORDER BY display_order ASC, id ASC;
      `;

      return {
        statusCode: 200,
        body: rows.map((row) => ({
          slug: row.slug,
          sectionLabel: row.section_label,
          sectionAside: row.section_aside,
          title: row.title,
          tagline: row.tagline,
          intro: row.intro,
          linkUrl: row.link_url,
          linkLabel: row.link_label,
          logoUrl: row.logo_url,
          partners: row.partners,
          reachLabel: row.reach_label,
          stats: row.stats,
          roles: row.roles,
          workshops: row.workshops,
        })),
      };
    } catch (error) {
      console.error("Failed to fetch impact project", error);
      return {
        statusCode: 500,
        body: { message: "Failed to fetch impact project" },
      };
    }
  },
);
