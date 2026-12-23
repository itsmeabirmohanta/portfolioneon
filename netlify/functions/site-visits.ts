import { readVisitId, recordSiteVisit } from "../../server/site-visits";
import { secureJsonHandler } from "./_lib/security";

export const handler = secureJsonHandler(
  { methods: ["POST", "OPTIONS"], rateLimit: { key: "site-visits", max: 30, windowMs: 60_000 } },
  async (event) => {
    let body: unknown;
    try {
      body = JSON.parse(event.body ?? "");
    } catch {
      return { statusCode: 400, body: { message: "Invalid visit ID" } };
    }

    const visitId = readVisitId(body);
    if (!visitId) {
      return { statusCode: 400, body: { message: "Invalid visit ID" } };
    }

    return { body: await recordSiteVisit(visitId) };
  },
);
