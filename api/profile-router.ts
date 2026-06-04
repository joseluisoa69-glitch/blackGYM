import { z } from "zod";
import { createRouter, authedQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { profiles } from "@db/schema";
import { eq } from "drizzle-orm";

export const profileRouter = createRouter({
  get: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    const result = await db.select().from(profiles).where(eq(profiles.userId, ctx.user.id)).limit(1);
    return result[0] || null;
  }),

  upsert: authedQuery.input(z.object({
    nombre: z.string().optional(),
    fechaNacimiento: z.string().optional(),
    pesoKg: z.number().optional(),
    alturaCm: z.number().optional(),
    genero: z.enum(["masculino", "femenino"]).optional(),
    objetivo: z.enum(["perder_peso", "ganar_musculo", "mantener", "fuerza", "resistencia"]).optional(),
    nivel: z.enum(["principiante", "intermedio", "avanzado"]).optional(),
    diasSemana: z.number().min(1).max(7).optional(),
    tiempoSesion: z.number().optional(),
    lesiones: z.string().optional(),
    notas: z.string().optional(),
  })).mutation(async ({ ctx, input }) => {
    const db = getDb();
    const existing = await db.select().from(profiles).where(eq(profiles.userId, ctx.user.id)).limit(1);

    if (existing.length > 0) {
      const updated = await db.update(profiles).set({ ...input, updatedAt: new Date() }).where(eq(profiles.id, existing[0].id)).returning();
      return updated[0];
    } else {
      const result = await db.insert(profiles).values({
        userId: ctx.user.id,
        ...input,
      }).returning();
      return result[0];
    }
  }),
});
