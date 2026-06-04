import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { env } from "../lib/env";
import * as schema from "@db/schema";
import * as relations from "@db/relations";

const fullSchema = { ...schema, ...relations };

let instance: ReturnType<typeof drizzle<typeof fullSchema>>;

export function getDb() {
  if (!instance) {
    // Parseamos la URL de conexión de forma nativa para decodificar caracteres especiales
    // como %23 (#) y %3F (?) en la contraseña antes de pasarla al driver
    const dbUrl = new URL(env.databaseUrl);
    const queryClient = postgres({
      host: dbUrl.hostname,
      port: parseInt(dbUrl.port || "5432"),
      database: dbUrl.pathname.substring(1),
      username: dbUrl.username,
      password: decodeURIComponent(dbUrl.password),
      ssl: "require", // Supabase requiere conexión segura SSL
      prepare: false,
    });

    instance = drizzle(queryClient, {
      schema: fullSchema,
    });
  }
  return instance;
}
