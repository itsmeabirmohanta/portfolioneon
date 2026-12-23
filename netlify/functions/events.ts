import type { Handler } from "@netlify/functions";
import { neon } from "@neondatabase/serverless";
import { secureJsonHandler } from "./_lib/security";

export const handler: Handler = secureJsonHandler(
  {
    methods: ["GET", "OPTIONS"],
    rateLimit: {
      key: "events",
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
        SELECT slug, title, year_label, description, tone, art, art_seed, media
        FROM events
        WHERE is_active = TRUE
        ORDER BY display_order ASC, id ASC;
      `;

      return {
        statusCode: 200,
        body: rows.map((row) => ({
          slug: row.slug,
          title: row.title,
          year: row.year_label,
          description: row.description,
          tone: row.tone,
          art: row.art,
          seed: row.art_seed,
          media: row.media,
        })),
      };
    } catch (error) {
      console.error("Failed to fetch events", error);
      return {
        statusCode: 500,
        body: { message: "Failed to fetch events" },
      };
    }
  },
);
