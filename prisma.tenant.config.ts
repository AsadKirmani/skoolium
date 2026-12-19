import "dotenv/config";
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
      connection: process.env["TENANT_SANDBOX_DATABASE_URL"]!,
    },
    migrations: {
      dir: "./migrations/tenant",
    },
  }),
});