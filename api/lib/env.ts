import "dotenv/config";

function required(name: string): string {
  const value = process.env[name];
  if (!value && process.env.NODE_ENV === "production") {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value ?? "";
}

export const env = {
  isProduction: process.env.NODE_ENV === "production",
  databaseUrl: required("DATABASE_URL"),
  firebaseProjectId: process.env.VITE_FIREBASE_PROJECT_ID ?? "blackgym-cdf9a",
  deepseekApiKey: process.env.DEEPSEEK_API_KEY ?? "",
  deepseekUrl: process.env.DEEPSEEK_URL ?? "https://api.deepseek.com/chat/completions",
  // Legacy / Compatibility
  appSecret: process.env.APP_SECRET ?? "default_secret",
  kimiOpenUrl: process.env.KIMI_OPEN_URL ?? "https://open.kimi.com",
};
