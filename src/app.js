import express from "express";
import cors from "cors";
import { toNodeHandler } from "better-auth/node";

import { requireJWT } from "./middleware/requireJWT.js";
import { errorHandler } from "./middleware/errorHandler.js";

import productRoutes from "./routes/productRoutes.js";
import sellerRoutes from "./routes/sellerRoutes.js";
import adminRoutes from "./routes/adminRoutes.js";
import adminProductRoutes from "./routes/adminProductRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import cartRoutes from "./routes/cartRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import paymentRoutes from "./routes/paymentRoutes.js";
import reviewRoutes from "./routes/reviewRoutes.js";
import sellerDashboardRoutes from "./routes/sellerDashboardRoutes.js";
import adminDashboardRoutes from "./routes/adminDashboardRoutes.js";
import buyerDashboardRoutes from "./routes/buyerDashboardRoutes.js";
import sellerSalesRoutes from "./routes/sellerSalesRoutes.js";
import downloadRoutes from "./routes/downloadRoutes.js";
import adminReviewRoutes from "./routes/adminReviewRoutes.js";
import sellerReviewRoutes from "./routes/sellerReviewRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import homeRoutes from "./routes/homeRoutes.js";
import aiRoutes from "./routes/aiRoutes.js";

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
app.use(express.urlencoded({ extended: false }));

app.use("/api/products", productRoutes);
app.use("/api/sellers", sellerRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/admin/products", adminProductRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/seller/dashboard", sellerDashboardRoutes);
app.use("/api/admin/dashboard", adminDashboardRoutes);
app.use("/api/buyer/dashboard", buyerDashboardRoutes);
app.use("/api/seller/reviews", sellerReviewRoutes);
app.use("/api/seller", sellerSalesRoutes);
app.use("/api/downloads", downloadRoutes);
app.use("/api/admin/reviews", adminReviewRoutes);
app.use("/api/users", userRoutes);
app.use("/api/home", homeRoutes);
app.use("/api/ai", aiRoutes);

app.get("/api/protected", requireJWT, (req, res) => {
  res.status(200).json({
    message: "JWT verified successfully!",
    user: req.user,
  });
});

app.get("/", (req, res) => {
  res.status(200).json({
    message: "PixelMart API is running!",
  });
});

app.use(errorHandler);

export default app;
