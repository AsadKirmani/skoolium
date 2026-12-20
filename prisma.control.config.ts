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
      path: "./prisma/control/**/*.prisma",
      requiredCapabilities: [...postgres18, ...postgresDriver],
    },
    db: {
      connection: process.env["CONTROL_DATABASE_URL"]!,
    },
    migrations: {
      dir: "./migrations/control",
    },
  }),
});
