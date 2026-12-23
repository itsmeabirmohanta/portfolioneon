import "dotenv/config";
import { ensureSiteVisitsTable } from "../server/site-visits";

await ensureSiteVisitsTable();
console.log("Site visits table is ready.");
