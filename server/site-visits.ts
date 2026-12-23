import { getNeonSqlClient } from "./neon";

const startingCount = 90;
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const readVisitId = (body: unknown): string | null => {
  if (!body || typeof body !== "object" || !("visitId" in body)) return null;
  const { visitId } = body;
  return typeof visitId === "string" && uuid.test(visitId) ? visitId : null;
};

export const ensureSiteVisitsTable = async () => {
  const sql = getNeonSqlClient();
  await sql`
    CREATE TABLE IF NOT EXISTS site_visits (
      visit_id UUID PRIMARY KEY
    )
  `;
};

export const recordSiteVisit = async (visitId: string) => {
  const sql = getNeonSqlClient();
  const [, [total]] = await sql.transaction([
    sql`
      INSERT INTO site_visits (visit_id)
      VALUES (${visitId})
      ON CONFLICT (visit_id) DO NOTHING
    `,
    sql`SELECT COUNT(*) AS visits FROM site_visits`,
  ]);
  return { count: startingCount + Number(total.visits) };
};
