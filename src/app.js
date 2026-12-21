import express from "express";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";

const app = express();

app.use(
  cors({
    origin: process.env.FRONTEND_URL,
    credentials: true,
  }),
);

export const configureAuthRoutes = (auth) => {
  app.all("/api/auth/{*any}", toNodeHandler(auth));
};

app.use(express.json());

app.get("/", (req, res) => {
  res.status(200).json({
    message: "PixelMart API is running!",
  });
});

export default app;
