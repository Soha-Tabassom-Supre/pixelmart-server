import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { getDB, getMongoClient } from "./database.js";

export const createAuth = () => {
  return betterAuth({
    database: mongodbAdapter(getDB(), {
      client: getMongoClient(),
    }),

    baseURL: process.env.BETTER_AUTH_URL,
    secret: process.env.BETTER_AUTH_SECRET,
    trustedOrigins: [process.env.FRONTEND_URL],

    emailAndPassword: {
      enabled: true,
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
          type: ["buyer", "seller", "admin"],
          required: false,
          defaultValue: "active",
          input: false,
        },

        sellerStatus: {
          type: ["buyer", "seller", "admin"],
          required: false,
          defaultValue: "not_applied",
          input: false,
        },
      },
    },
  });
};
