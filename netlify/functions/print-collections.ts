import type { Handler } from "@netlify/functions";
import { neon } from "@neondatabase/serverless";
import { secureJsonHandler } from "./_lib/security";

export const handler: Handler = secureJsonHandler(
  {
    methods: ["GET", "OPTIONS"],
    rateLimit: {
      key: "print-collections",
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
        SELECT slug, label, cover_title, cover_subtitle, cover_line, pieces
        FROM print_collections
        WHERE is_active = TRUE
        ORDER BY display_order ASC, id ASC;
      `;

      return {
        statusCode: 200,
        body: rows.map((row) => ({
          slug: row.slug,
          label: row.label,
          coverTitle: row.cover_title,
          coverSubtitle: row.cover_subtitle,
          coverLine: row.cover_line,
          pieces: row.pieces,
        })),
      };
    } catch (error) {
      console.error("Failed to fetch print-collections", error);
      return {
        statusCode: 500,
        body: { message: "Failed to fetch print-collections" },
      };
    }
  },
);
