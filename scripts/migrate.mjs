import { readFileSync } from "node:fs";
import pg from "pg";
if (!process.env.DATABASE_URL) {
  console.log("DATABASE_URL absent; migration skipped.");
  process.exit(0);
}
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
try {
  for (const migration of [
    "supabase/migrations/202611070001_phase1.sql",
    "supabase/migrations/202612210001_phase3_city_scans.sql",
    "supabase/migrations/202612240001_kingdom_missions.sql",
    "supabase/migrations/202612240002_agents_providers.sql",
    "supabase/migrations/202612240003_mission_planning.sql",
    "supabase/migrations/202612240004_mission_pull_requests.sql",
    "supabase/migrations/202612240005_mission_agent_activity.sql",
    "supabase/migrations/202612240006_local_runtime_pairing.sql",
  ]) {
    await pool.query(readFileSync(migration, "utf8"));
    console.log(`Applied ${migration}.`);
  }
} finally {
  await pool.end();
}
