import * as jose from "jose";
import { getDb } from "../queries/connection";
import { users as usersTable } from "@db/schema";
import { eq } from "drizzle-orm";
import { Errors } from "@contracts/errors";

const FIREBASE_PROJECT_ID = process.env.VITE_FIREBASE_PROJECT_ID || "blackgym-cdf9a";

const jwks = jose.createRemoteJWKSet(
  new URL("https://www.googleapis.com/robot/v1/metadata/jwk/securetoken@system.gserviceaccount.io"),
);

export async function verifyFirebaseToken(token: string) {
  if (process.env.NODE_ENV !== "production") {
    // Development shortcut – decode without remote verification
    const payload = jose.decodeJwt(token) as any;
    return {
      uid: payload.sub as string,
      email: (payload.email as string) || "",
      name: (payload.name as string) || "",
      picture: (payload.picture as string) || "",
    };
  }

  const { payload } = await jose.jwtVerify(token, jwks, {
    issuer: `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`,
    audience: FIREBASE_PROJECT_ID,
  });

  return {
    uid: payload.sub as string,
    email: (payload.email as string) || "",
    name: (payload.name as string) || "",
    picture: (payload.picture as string) || "",
  };
}

export async function authenticateRequest(headers: Headers) {
  const db = getDb();

  if (process.env.NODE_ENV !== "production") {
    console.log("[auth] Dev mode auth bypass: fetching/creating test user in Supabase.");
    try {
      const existing = await db.select().from(usersTable).limit(1);
      if (existing[0]) {
        return existing[0];
      }

      // Create a test user if database is empty
      const inserted = await db
        .insert(usersTable)
        .values({
          unionId: "dev-test-user-uid",
          name: "Admin de Pruebas",
          email: "admin@pruebas.com",
          avatar: "https://api.dicebear.com/7.x/adventurer/svg?seed=admin",
          role: "admin",
          lastSignInAt: new Date(),
        })
        .returning();
      return inserted[0];
    } catch (dbError) {
      console.error("[auth] Supabase database query failed. Returning memory mock user:", dbError);
      return {
        id: 1,
        unionId: "dev-test-user-uid",
        name: "Usuario Temporal (Offline)",
        email: "offline@pruebas.com",
        avatar: null,
        role: "admin" as const,
        createdAt: new Date(),
        updatedAt: new Date(),
        lastSignInAt: new Date(),
      };
    }
  }

  const authHeader = headers.get("authorization") || "";
  if (!authHeader.startsWith("Bearer ")) {
    console.warn("[auth] No Bearer token found in Authorization header.");
    throw Errors.forbidden("Invalid authentication token.");
  }

  const token = authHeader.substring(7);
  try {
    const firebaseUser = await verifyFirebaseToken(token);

    // Find user in Supabase DB
    const user = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.unionId, firebaseUser.uid))
      .limit(1);

    if (!user[0]) {
      // Create user using returning()
      const inserted = await db
        .insert(usersTable)
        .values({
          unionId: firebaseUser.uid,
          name: firebaseUser.name || firebaseUser.email.split("@")[0],
          email: firebaseUser.email,
          avatar: firebaseUser.picture,
          role: "user",
          lastSignInAt: new Date(),
        })
        .returning();
      return inserted[0];
    } else {
      // Update last sign in using returning()
      const updated = await db
        .update(usersTable)
        .set({
          lastSignInAt: new Date(),
          name: firebaseUser.name || user[0].name,
          avatar: firebaseUser.picture || user[0].avatar,
        })
        .where(eq(usersTable.id, user[0].id))
        .returning();
      return updated[0];
    }
  } catch (error) {
    console.error("[auth] Firebase token verification failed:", error);
    throw Errors.forbidden("Invalid or expired authentication token.");
  }
}
