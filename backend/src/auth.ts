import { betterAuth } from "better-auth";
import { admin, bearer } from "better-auth/plugins";
import { Pool } from "pg";
import { passwordValidation } from "./lib/password-validation-plugin.js";
import { google } from "better-auth/social-providers";
import { createInitialCategories } from "./api/transactions/repositories/transactionRepos.js";

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

pool.on("connect", (client) => {
  client.query("SET search_path TO public");
});

export const auth = betterAuth({
  database: pool,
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
  trustedOrigins: [
    "http://localhost",
    "http://localhost:5173",
  ],
  plugins: [
    admin(),
    passwordValidation(),
    bearer(),
  ],
});
