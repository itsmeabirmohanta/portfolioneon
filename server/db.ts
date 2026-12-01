import type { NeonQueryFunction } from "@neondatabase/serverless";
import {
  channelVideoSeedData,
  designGallerySeedData,
  featuredProjectSeedData,
} from "./data/portfolio-seed-data";
import { events as eventSeedData } from "../src/data/events";
import { printCollections as printCollectionSeedData } from "../src/data/print-materials";

const createTables = async (sql: NeonQueryFunction<false, false>) => {
  await sql`
    CREATE TABLE IF NOT EXISTS featured_projects (
      id SERIAL PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      case_study_url TEXT NOT NULL,
      prototype_url TEXT NOT NULL,
      image_url TEXT NOT NULL,
      display_order INTEGER NOT NULL DEFAULT 0,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS design_gallery (
      id SERIAL PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      year_label TEXT NOT NULL,
      image_url TEXT NOT NULL,
      display_order INTEGER NOT NULL DEFAULT 0,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  await sql`
    CREATE TABLE IF NOT EXISTS channel_videos (
      id SERIAL PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      embed_url TEXT NOT NULL,
      display_order INTEGER NOT NULL DEFAULT 0,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  // Events: the folder art recipe and the media list are stored as JSONB.
  await sql`
    CREATE TABLE IF NOT EXISTS events (
      id SERIAL PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      year_label TEXT NOT NULL,
      description TEXT NOT NULL,
      tone TEXT NOT NULL DEFAULT 'dark',
      art JSONB NOT NULL,
      art_seed INTEGER NOT NULL DEFAULT 0,
      media JSONB NOT NULL DEFAULT '[]'::jsonb,
      display_order INTEGER NOT NULL DEFAULT 0,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;

  // Print materials: one row per folder, its pieces stored as a JSONB array.
  await sql`
    CREATE TABLE IF NOT EXISTS print_collections (
      id SERIAL PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      label TEXT NOT NULL,
      cover_title TEXT NOT NULL,
      cover_subtitle TEXT NOT NULL,
      cover_line TEXT NOT NULL,
      pieces JSONB NOT NULL DEFAULT '[]'::jsonb,
      display_order INTEGER NOT NULL DEFAULT 0,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;
};

export const seedPortfolioTables = async (sql: NeonQueryFunction<false, false>) => {
  await createTables(sql);

  for (const project of featuredProjectSeedData) {
    await sql`
      INSERT INTO featured_projects (
        slug,
        title,
        description,
        case_study_url,
        prototype_url,
        image_url,
        display_order,
        is_active,
        updated_at
      )
      VALUES (
        ${project.slug},
        ${project.title},
        ${project.description},
        ${project.caseStudyUrl},
        ${project.prototypeUrl},
        ${project.imageUrl},
        ${project.displayOrder},
        TRUE,
        NOW()
      )
      ON CONFLICT (slug)
      DO UPDATE SET
        title = EXCLUDED.title,
        description = EXCLUDED.description,
        case_study_url = EXCLUDED.case_study_url,
        prototype_url = EXCLUDED.prototype_url,
        image_url = EXCLUDED.image_url,
        display_order = EXCLUDED.display_order,
        is_active = TRUE,
        updated_at = NOW();
    `;
  }

  for (const item of designGallerySeedData) {
    await sql`
      INSERT INTO design_gallery (
        slug,
        title,
        year_label,
        image_url,
        display_order,
        is_active,
        updated_at
      )
      VALUES (
        ${item.slug},
        ${item.title},
        ${item.year},
        ${item.imageUrl},
        ${item.displayOrder},
        TRUE,
        NOW()
      )
      ON CONFLICT (slug)
      DO UPDATE SET
        title = EXCLUDED.title,
        year_label = EXCLUDED.year_label,
        image_url = EXCLUDED.image_url,
        display_order = EXCLUDED.display_order,
        is_active = TRUE,
        updated_at = NOW();
    `;
  }

  await sql`
    UPDATE channel_videos
    SET is_active = FALSE,
        updated_at = NOW();
  `;

  for (const video of channelVideoSeedData) {
    await sql`
      INSERT INTO channel_videos (
        slug,
        title,
        embed_url,
        display_order,
        is_active,
        updated_at
      )
      VALUES (
        ${video.slug},
        ${video.title},
        ${video.embedUrl},
        ${video.displayOrder},
        TRUE,
        NOW()
      )
      ON CONFLICT (slug)
      DO UPDATE SET
        title = EXCLUDED.title,
        embed_url = EXCLUDED.embed_url,
        display_order = EXCLUDED.display_order,
        is_active = TRUE,
        updated_at = NOW();
    `;
  }

  // Anything not in the seed (a removed event or folder) is switched off, not left behind.
  await sql`UPDATE events SET is_active = FALSE, updated_at = NOW();`;

  for (const [index, event] of eventSeedData.entries()) {
    await sql`
      INSERT INTO events (slug, title, year_label, description, tone, art, art_seed, media, display_order, is_active, updated_at)
      VALUES (
        ${event.slug},
        ${event.title},
        ${event.year},
        ${event.description},
        ${event.tone},
        ${JSON.stringify(event.art)}::jsonb,
        ${event.seed},
        ${JSON.stringify(event.media)}::jsonb,
        ${index},
        TRUE,
        NOW()
      )
      ON CONFLICT (slug)
      DO UPDATE SET
        title = EXCLUDED.title,
        year_label = EXCLUDED.year_label,
        description = EXCLUDED.description,
        tone = EXCLUDED.tone,
        art = EXCLUDED.art,
        art_seed = EXCLUDED.art_seed,
        media = EXCLUDED.media,
        display_order = EXCLUDED.display_order,
        is_active = TRUE,
        updated_at = NOW();
    `;
  }

  await sql`UPDATE print_collections SET is_active = FALSE, updated_at = NOW();`;

  for (const [index, collection] of printCollectionSeedData.entries()) {
    await sql`
      INSERT INTO print_collections (slug, label, cover_title, cover_subtitle, cover_line, pieces, display_order, is_active, updated_at)
      VALUES (
        ${collection.slug},
        ${collection.label},
        ${collection.coverTitle},
        ${collection.coverSubtitle},
        ${collection.coverLine},
        ${JSON.stringify(collection.pieces)}::jsonb,
        ${index},
        TRUE,
        NOW()
      )
      ON CONFLICT (slug)
      DO UPDATE SET
        label = EXCLUDED.label,
        cover_title = EXCLUDED.cover_title,
        cover_subtitle = EXCLUDED.cover_subtitle,
        cover_line = EXCLUDED.cover_line,
        pieces = EXCLUDED.pieces,
        display_order = EXCLUDED.display_order,
        is_active = TRUE,
        updated_at = NOW();
    `;
  }
};

export type FeaturedProjectRow = {
  id: number;
  title: string;
  description: string;
  case_study_url: string;
  prototype_url: string;
  image_url: string;
};

export type DesignGalleryRow = {
  id: number;
  title: string;
  year_label: string;
  image_url: string;
};

export type ChannelVideoRow = {
  id: number;
  title: string;
  embed_url: string;
};

export const getFeaturedProjects = async (sql: NeonQueryFunction<false, false>) => {
  const rows = await sql`
    SELECT id, title, description, case_study_url, prototype_url, image_url
    FROM featured_projects
    WHERE is_active = TRUE
    ORDER BY display_order ASC, id ASC;
  `;

  return rows as FeaturedProjectRow[];
};

export const getDesignGallery = async (sql: NeonQueryFunction<false, false>) => {
  const rows = await sql`
    SELECT id, title, year_label, image_url
    FROM design_gallery
    WHERE is_active = TRUE
    ORDER BY display_order ASC, id ASC;
  `;

  return rows as DesignGalleryRow[];
};

export const getChannelVideos = async (sql: NeonQueryFunction<false, false>) => {
  const rows = await sql`
    SELECT id, title, embed_url
    FROM channel_videos
    WHERE is_active = TRUE
    ORDER BY display_order ASC, id ASC;
  `;

  return rows as ChannelVideoRow[];
};

export type EventRow = {
  slug: string;
  title: string;
  year_label: string;
  description: string;
  tone: "light" | "dark";
  art: unknown;
  art_seed: number;
  media: unknown;
};

export type PrintCollectionRow = {
  slug: string;
  label: string;
  cover_title: string;
  cover_subtitle: string;
  cover_line: string;
  pieces: unknown;
};

export const getEvents = async (sql: NeonQueryFunction<false, false>) => {
  const rows = await sql`
    SELECT slug, title, year_label, description, tone, art, art_seed, media
    FROM events
    WHERE is_active = TRUE
    ORDER BY display_order ASC, id ASC;
  `;

  return rows as EventRow[];
};

export const getPrintCollections = async (sql: NeonQueryFunction<false, false>) => {
  const rows = await sql`
    SELECT slug, label, cover_title, cover_subtitle, cover_line, pieces
    FROM print_collections
    WHERE is_active = TRUE
    ORDER BY display_order ASC, id ASC;
  `;

  return rows as PrintCollectionRow[];
};

/** Row to the shape the front end uses (same as src/data/events.ts). */
export const toEventPayload = (row: EventRow) => ({
  slug: row.slug,
  title: row.title,
  year: row.year_label,
  description: row.description,
  tone: row.tone,
  art: row.art,
  seed: row.art_seed,
  media: row.media,
});

/** Row to the shape the front end uses (same as src/data/print-materials.ts). */
export const toPrintCollectionPayload = (row: PrintCollectionRow) => ({
  slug: row.slug,
  label: row.label,
  coverTitle: row.cover_title,
  coverSubtitle: row.cover_subtitle,
  coverLine: row.cover_line,
  pieces: row.pieces,
});

// ---------------------------------------------------------------------------
// Yashoda AI impact section. Kept OUT of seedPortfolioTables on purpose: it is seeded on its own by
// scripts/seed-impact.ts, so running the main seed never touches (or re-creates) this table.
// ---------------------------------------------------------------------------

export const ensureImpactTable = async (sql: NeonQueryFunction<false, false>) => {
  await sql`
    CREATE TABLE IF NOT EXISTS impact_projects (
      id SERIAL PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      section_label TEXT NOT NULL DEFAULT 'Impact project',
      section_aside TEXT NOT NULL DEFAULT '',
      title TEXT NOT NULL,
      tagline TEXT NOT NULL DEFAULT '',
      intro TEXT NOT NULL DEFAULT '',
      link_url TEXT NOT NULL DEFAULT '',
      link_label TEXT NOT NULL DEFAULT 'Learn more',
      logo_url TEXT NOT NULL DEFAULT '',
      partners JSONB NOT NULL DEFAULT '[]'::jsonb,
      reach_label TEXT NOT NULL DEFAULT 'Reach',
      stats JSONB NOT NULL DEFAULT '[]'::jsonb,
      roles JSONB NOT NULL DEFAULT '[]'::jsonb,
      workshops JSONB NOT NULL DEFAULT '[]'::jsonb,
      display_order INTEGER NOT NULL DEFAULT 0,
      is_active BOOLEAN NOT NULL DEFAULT TRUE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;
};

export type ImpactProjectRow = {
  slug: string;
  section_label: string;
  section_aside: string;
  title: string;
  tagline: string;
  intro: string;
  link_url: string;
  link_label: string;
  logo_url: string;
  partners: unknown;
  reach_label: string;
  stats: unknown;
  roles: unknown;
  workshops: unknown;
};

export const getImpactProjects = async (sql: NeonQueryFunction<false, false>) => {
  const rows = await sql`
    SELECT slug, section_label, section_aside, title, tagline, intro, link_url, link_label, logo_url,
           partners, reach_label, stats, roles, workshops
    FROM impact_projects
    WHERE is_active = TRUE
    ORDER BY display_order ASC, id ASC;
  `;

  return rows as ImpactProjectRow[];
};

/** Row to the shape the front end uses (same as src/data/impact.ts). */
export const toImpactPayload = (row: ImpactProjectRow) => ({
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
});
