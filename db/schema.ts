import {
  pgTable,
  pgEnum,
  serial,
  varchar,
  text,
  timestamp,
  integer,
  real,
  boolean,
} from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("role", ["user", "admin"]);
export const generoEnum = pgEnum("genero", ["masculino", "femenino"]);
export const objetivoEnum = pgEnum("objetivo", ["perder_peso", "ganar_musculo", "mantener", "fuerza", "resistencia"]);
export const nivelEnum = pgEnum("nivel", ["principiante", "intermedio", "avanzado"]);
export const dificultadEnum = pgEnum("dificultad", ["facil", "intermedio", "avanzado"]);

// Mapeo: users -> clientes
export const users = pgTable("clientes", {
  id: serial("id").primaryKey(),
  unionId: varchar("unionId", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }),
  email: varchar("email", { length: 320 }),
  avatar: text("avatar"),
  role: roleEnum("role").default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
  lastSignInAt: timestamp("lastSignInAt").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// Mapeo: profiles -> perfiles
export const profiles = pgTable("perfiles", {
  id: serial("id").primaryKey(),
  userId: integer("userId").notNull().references(() => users.id),
  nombre: varchar("nombre", { length: 255 }),
  fechaNacimiento: varchar("fechaNacimiento", { length: 10 }),
  pesoKg: real("pesoKg"),
  alturaCm: integer("alturaCm"),
  genero: generoEnum("genero").default("masculino"),
  objetivo: objetivoEnum("objetivo").default("mantener"),
  nivel: nivelEnum("nivel").default("principiante"),
  diasSemana: integer("diasSemana").default(3),
  tiempoSesion: integer("tiempoSesion").default(60),
  lesiones: text("lesiones"),
  notas: text("notas"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type Profile = typeof profiles.$inferSelect;
export type InsertProfile = typeof profiles.$inferInsert;

// Mapeo: exercise_library -> exercise_library (ya coincide)
export const exerciseLibrary = pgTable("exercise_library", {
  id: serial("id").primaryKey(),
  nombre: varchar("nombre", { length: 255 }).notNull(),
  grupoMuscular: varchar("grupoMuscular", { length: 100 }).notNull(),
  equipo: varchar("equipo", { length: 100 }).default("destacado"),
  dificultad: dificultadEnum("dificultad").default("intermedio"),
  descripcion: text("descripcion"),
  instrucciones: text("instrucciones"),
  imagenUrl: text("imagenUrl"),
  videoUrl: text("videoUrl"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ExerciseLibrary = typeof exerciseLibrary.$inferSelect;

// Mapeo: routines -> rutinas
export const routines = pgTable("rutinas", {
  id: serial("id").primaryKey(),
  profileId: integer("profileId").notNull().references(() => profiles.id),
  nombre: varchar("nombre", { length: 255 }).notNull(),
  descripcion: text("descripcion"),
  diasPorSemana: integer("diasPorSemana").default(3),
  activa: boolean("activa").default(true),
  source: varchar("source", { length: 20 }).default("manual"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Routine = typeof routines.$inferSelect;

// Mapeo: routine_days -> rutina_dias
export const routineDays = pgTable("rutina_dias", {
  id: serial("id").primaryKey(),
  routineId: integer("routineId").notNull().references(() => routines.id),
  nombreDia: varchar("nombreDia", { length: 255 }).notNull(),
  orden: integer("orden").default(1),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type RoutineDay = typeof routineDays.$inferSelect;

// Mapeo: exercises -> ejercicios
export const exercises = pgTable("ejercicios", {
  id: serial("id").primaryKey(),
  dayId: integer("dayId").notNull().references(() => routineDays.id),
  nombre: varchar("nombre", { length: 255 }).notNull(),
  grupoMuscular: varchar("grupoMuscular", { length: 100 }),
  series: integer("series").default(3),
  repeticiones: varchar("repeticiones", { length: 50 }).default("8-12"),
  descansoSegundos: integer("descansoSegundos").default(60),
  notas: text("notas"),
  orden: integer("orden").default(1),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Exercise = typeof exercises.$inferSelect;

// Mapeo: workouts -> entrenamientos
export const workouts = pgTable("entrenamientos", {
  id: serial("id").primaryKey(),
  profileId: integer("profileId").notNull().references(() => profiles.id),
  routineId: integer("routineId").references(() => routines.id),
  diaNombre: varchar("diaNombre", { length: 255 }),
  fecha: timestamp("fecha").defaultNow().notNull(),
  fechaFin: timestamp("fechaFin"),
  duracionMinutos: integer("duracionMinutos"),
  completado: boolean("completado").default(false),
  volumenTotal: integer("volumenTotal").default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Workout = typeof workouts.$inferSelect;

// Mapeo: sets_done -> series_realizadas
export const setsDone = pgTable("series_realizadas", {
  id: serial("id").primaryKey(),
  workoutId: integer("workoutId").notNull().references(() => workouts.id),
  exerciseName: varchar("exerciseName", { length: 255 }).notNull(),
  setNumber: integer("setNumber").default(1),
  pesoKg: real("pesoKg"),
  reps: integer("reps"),
  rpe: integer("rpe"),
  completado: boolean("completado").default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type SetDone = typeof setsDone.$inferSelect;

// Mapeo: body_progress -> progreso_cuerpo
export const bodyProgress = pgTable("progreso_cuerpo", {
  id: serial("id").primaryKey(),
  profileId: integer("profileId").notNull().references(() => profiles.id),
  peso: real("peso"),
  grasaCorporal: real("grasaCorporal"),
  pecho: real("pecho"),
  cintura: real("cintura"),
  cadera: real("cadera"),
  biceps: real("biceps"),
  muslo: real("muslo"),
  fecha: timestamp("fecha").defaultNow().notNull(),
});

export type BodyProgress = typeof bodyProgress.$inferSelect;

// Mapeo: streaks -> (no veo esta tabla en tu lista, la dejamos como streaks o la creamos)
export const streaks = pgTable("streaks", {
  id: serial("id").primaryKey(),
  profileId: integer("profileId").notNull().references(() => profiles.id),
  currentStreak: integer("currentStreak").default(0),
  longestStreak: integer("longestStreak").default(0),
  lastWorkoutDate: timestamp("lastWorkoutDate"),
  weeklyGoal: integer("weeklyGoal").default(4),
  weeklyCompleted: integer("weeklyCompleted").default(0),
  weekStartDate: timestamp("weekStartDate"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type Streak = typeof streaks.$inferSelect;