import type { BetterAuthPlugin } from "better-auth";
import { createAuthMiddleware, APIError } from "better-auth/api";

export const passwordValidation = () => {
  return {
    id: "password-validation",
    hooks: {
      before: [
        {
          matcher: (context) =>
            context.path === "/sign-up/email" ||
            context.path === "/admin/create-user" ||
            context.path === "/reset-password" ||
            context.path === "/change-password",
          handler: createAuthMiddleware(async (ctx) => {
            const password = ctx.body?.password || ctx.body?.newPassword;
            if (!password) return { context: ctx };

            if (password.length < 8) {
              throw new APIError("BAD_REQUEST", {
                message: "Password must be at least 8 characters long",
              });
            }
            if (password.length > 128) {
              throw new APIError("BAD_REQUEST", {
                message: "Password must not exceed 128 characters",
              });
            }

            const errors: string[] = [];
            if (!/[A-Z]/.test(password)) errors.push("one uppercase letter");
            if (!/[a-z]/.test(password)) errors.push("one lowercase letter");
            if (!/[0-9]/.test(password)) errors.push("one number");

            if (errors.length > 0) {
              throw new APIError("BAD_REQUEST", {
                message: `Password must contain: ${errors.join(", ")}`,
              });
            }
            return { context: ctx };
          }),
        },
      ],
    },
  } satisfies BetterAuthPlugin;
};
