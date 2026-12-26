import { Router } from "express";
import {
  getFeaturedProductsController,
  getTrendingProductsController,
  getFeaturedCreatorsController,
  getGenuineCustomerReviewsController,
} from "../controllers/homeController.js";

const router = Router();

router.get("/featured-products", getFeaturedProductsController);
router.get("/trending-products", getTrendingProductsController);
router.get("/featured-creators", getFeaturedCreatorsController);
router.get("/customer-reviews", getGenuineCustomerReviewsController);
export default router;
