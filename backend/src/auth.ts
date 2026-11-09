import { betterAuth } from "better-auth";
import { admin, bearer } from "better-auth/plugins";
import { getPool } from "./db/connection.js";
import { passwordValidation } from "./lib/password-validation-plugin.js";
import { google } from "better-auth/social-providers";
import { createInitialCategories } from "./api/transactions/services/transactionServices.js";

// Origins allowed for auth (CSRF/Origin checks). Comma-separated env override,
// falling back to local dev hosts. e.g. TRUSTED_ORIGINS=http://track-wallet.tailnet.ts.net
export const trustedOrigins = (process.env.TRUSTED_ORIGINS
  ?.split(",")
  .map((o) => o.trim())
  .filter(Boolean)) ?? ["http://localhost", "http://localhost:5173"];

export const auth = betterAuth({
  // The app's single pool. server.ts calls initializePool() before importing
  // app.js (and so this file), so the pool exists by the time this runs.
  database: getPool(),
  emailAndPassword: {
    enabled: true,
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID as string,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
      prompt: "select_account",
    },
  },
  session: {
    expiresIn: 60 * 60,
    updateAge: 60 * 10,
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          await createInitialCategories(user.id);
        },
      },
    },
  },
  trustedOrigins,
  plugins: [
    admin(),
    passwordValidation(),
    bearer(),
  ],
});
