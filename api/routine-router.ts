import { z } from "zod";
import { createRouter, authedQuery } from "./middleware";
import { getDb } from "./queries/connection";
import { routines, routineDays, exercises, profiles } from "@db/schema";
import { eq, and, desc } from "drizzle-orm";

export const routineRouter = createRouter({
  getActive: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    const profile = await db.select().from(profiles).where(eq(profiles.userId, ctx.user.id)).limit(1);
    if (!profile[0]) return null;

    const routine = await db.select().from(routines)
      .where(and(eq(routines.profileId, profile[0].id), eq(routines.activa, true)))
      .limit(1);

    if (!routine[0]) return null;

    const days = await db.select().from(routineDays)
      .where(eq(routineDays.routineId, routine[0].id))
      .orderBy(routineDays.orden);

    const daysWithExercises = await Promise.all(
      days.map(async (day) => {
        const exs = await db.select().from(exercises)
          .where(eq(exercises.dayId, day.id))
          .orderBy(exercises.orden);
        return { ...day, exercises: exs };
      })
    );

    return { ...routine[0], days: daysWithExercises };
  }),

  getById: authedQuery.input(z.object({ id: z.number() })).query(async ({ input }) => {
    const db = getDb();
    const routine = await db.select().from(routines).where(eq(routines.id, input.id)).limit(1);
    if (!routine[0]) return null;

    const days = await db.select().from(routineDays)
      .where(eq(routineDays.routineId, routine[0].id))
      .orderBy(routineDays.orden);

    const daysWithExercises = await Promise.all(
      days.map(async (day) => {
        const exs = await db.select().from(exercises)
          .where(eq(exercises.dayId, day.id))
          .orderBy(exercises.orden);
        return { ...day, exercises: exs };
      })
    );

    return { ...routine[0], days: daysWithExercises };
  }),

  list: authedQuery.query(async ({ ctx }) => {
    const db = getDb();
    const profile = await db.select().from(profiles).where(eq(profiles.userId, ctx.user.id)).limit(1);
    if (!profile[0]) return [];

    return db.select().from(routines)
      .where(eq(routines.profileId, profile[0].id))
      .orderBy(desc(routines.createdAt));
  }),

  create: authedQuery.input(z.object({
    nombre: z.string(),
    descripcion: z.string().optional(),
    diasPorSemana: z.number().default(3),
    source: z.string().default("manual"),
    days: z.array(z.object({
      nombreDia: z.string(),
      orden: z.number(),
      ejercicios: z.array(z.object({
        nombre: z.string(),
        grupoMuscular: z.string().optional(),
        series: z.number().default(3),
        repeticiones: z.string().default("8-12"),
        descansoSegundos: z.number().default(60),
        notas: z.string().optional(),
        orden: z.number(),
      })),
    })),
  })).mutation(async ({ ctx, input }) => {
    const db = getDb();
    const profile = await db.select().from(profiles).where(eq(profiles.userId, ctx.user.id)).limit(1);
    if (!profile[0]) throw new Error("Profile not found");

    // Deactivate existing routines
    await db.update(routines).set({ activa: false })
      .where(eq(routines.profileId, profile[0].id));

    // Create new routine
    const routineResult = await db.insert(routines).values({
      profileId: profile[0].id,
      nombre: input.nombre,
      descripcion: input.descripcion,
      diasPorSemana: input.diasPorSemana,
      activa: true,
      source: input.source,
    }).returning();

    const routineId = routineResult[0].id;

    // Create days and exercises
    for (const day of input.days) {
      const dayResult = await db.insert(routineDays).values({
        routineId,
        nombreDia: day.nombreDia,
        orden: day.orden,
      }).returning();
      const dayId = dayResult[0].id;

      for (const ej of day.ejercicios) {
        await db.insert(exercises).values({
          dayId,
          nombre: ej.nombre,
          grupoMuscular: ej.grupoMuscular,
          series: ej.series,
          repeticiones: ej.repeticiones,
          descansoSegundos: ej.descansoSegundos,
          notas: ej.notas,
          orden: ej.orden,
        });
      }
    }

    return { id: routineId, success: true };
  }),

  deactivate: authedQuery.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
    const db = getDb();
    await db.update(routines).set({ activa: false }).where(eq(routines.id, input.id));
    return { success: true };
  }),

  generateAI: authedQuery.input(z.object({
    nombre: z.string(),
    edad: z.string(),
    pesoKg: z.string(),
    alturaCm: z.string(),
    genero: z.enum(["masculino", "femenino"]),
    objetivo: z.string(),
    nivel: z.string(),
    diasSemana: z.number(),
    tiempoSesion: z.number(),
    lesiones: z.string().optional(),
    notas: z.string().optional(),
  })).mutation(async ({ input }) => {
    const deepseekKey = process.env.DEEPSEEK_API_KEY || "sk-TU_NUEVA_KEY_AQUI";
    const deepseekUrl = process.env.DEEPSEEK_URL || "https://api.deepseek.com/chat/completions";

    if (!deepseekKey || deepseekKey === "sk-TU_NUEVA_KEY_AQUI") {
      throw new Error("Por favor configura tu DEEPSEEK_API_KEY en el archivo .env");
    }

    const systemPrompt = `Eres un entrenador personal de élite y experto en biomecánica. Tu tarea es generar una rutina de entrenamiento personalizada detallada en formato JSON.
El JSON retornado debe cumplir exactamente con esta estructura:
{
  "nombre": "Nombre de la rutina",
  "descripcion": "Descripción detallada",
  "diasPorSemana": 3,
  "days": [
    {
      "nombreDia": "Día 1: Empuje (o similar)",
      "orden": 1,
      "ejercicios": [
        {
          "nombre": "Press de Banca",
          "grupoMuscular": "pecho",
          "series": 4,
          "repeticiones": "8-10",
          "descansoSegundos": 90,
          "notas": "Controlar excéntrica"
        }
      ]
    }
  ]
}`;

    const userPrompt = `Perfil de usuario:
- Edad: ${input.edad} años
- Género: ${input.genero}
- Peso: ${input.pesoKg} kg
- Altura: ${input.alturaCm} cm
- Objetivo: ${input.objetivo}
- Nivel: ${input.nivel}
- Días por semana: ${input.diasSemana}
- Tiempo de sesión: ${input.tiempoSesion} minutos
- Lesiones/Limitaciones: ${input.lesiones || "Ninguna"}
- Notas adicionales: ${input.notas || "Ninguna"}

Por favor, genera la rutina optimizada para este perfil. Devuelve exclusivamente la estructura JSON solicitada.`;

    const response = await fetch(deepseekUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${deepseekKey}`
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        response_format: { type: "json_object" }
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Error en API de DeepSeek (${response.status}): ${errorText}`);
    }

    const data = await response.json() as any;
    const content = data.choices[0].message.content;
    return JSON.parse(content);
  }),
});
