import { config } from "dotenv";
config({ path: ".env.local" });
config({ path: ".env" });
import { definePrismaConfig } from "prisma/config";
import {
  defineConfig as ormConfig,
  postgres18,
  postgresDriver,
} from "@prisma/orm-postgres/config";

export default definePrismaConfig({
  parent: false,
  orm: ormConfig({
    contract: {
      path: "./prisma/tenant/**/*.prisma",
      requiredCapabilities: [...postgres18, ...postgresDriver],
    },
    db: {
      connection: process.env["SEED_K12_DATABASE_URL"]!,
    },
    migrations: {
      dir: "./migrations/tenant",
    },
  }),
});
