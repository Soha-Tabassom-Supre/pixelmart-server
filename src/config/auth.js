import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { getDB, getMongoClient } from "./database.js";
import { jwt } from "better-auth/plugins";

export const createAuth = () => {
  return betterAuth({
    database: mongodbAdapter(getDB(), {
      client: getMongoClient(),
    }),

    baseURL: process.env.BETTER_AUTH_URL,
    secret: process.env.BETTER_AUTH_SECRET,
    trustedOrigins: [process.env.FRONTEND_URL],

    advanced: {
      defaultCookieAttributes: {
        sameSite: "none",
        secure: true,
      },
    },
    
    plugins: [jwt()],

    emailAndPassword: {
      enabled: true,
    },

    socialProviders: {
      google: {
        clientId: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      },
    },

    user: {
      modelName: "users",

      additionalFields: {
        role: {
          type: ["buyer", "seller", "admin"],
          required: false,
          defaultValue: "buyer",
          input: false,
        },

        accountStatus: {
          type: ["active", "blocked"],
          required: false,
          defaultValue: "active",
          input: false,
        },

        sellerStatus: {
          type: ["not_applied", "pending", "rejected", "active", "suspended"],
          required: false,
          defaultValue: "not_applied",
          input: false,
        },
      },
    },
  });
};
