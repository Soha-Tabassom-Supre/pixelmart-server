# PixelMart Backend

The backend API for **PixelMart**, a multi-vendor digital products marketplace where creators can sell digital products and buyers can discover, purchase, review, and download them.

## Features

- User authentication with email/password and Google OAuth.
- Role-based access control for buyers, sellers, and administrators.
- Seller applications and admin approval.
- Digital product creation, management, moderation, and publishing.
- Product categories and filtering.
- Shopping cart and order management.
- SSLCommerz payment integration (BDT).
- Secure digital product downloads.
- Buyer, seller, and admin dashboards.
- Product reviews and moderation.
- Seller sales and earnings management.
- AI-powered product recommendations using Google Gemini.
- File storage using Supabase Storage.

## Technology Stack

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express 5 | REST API framework |
| MongoDB | Database |
| Better Auth | Authentication |
| JOSE | JWT verification |
| Zod | Request validation |
| Supabase | Digital file storage |
| Google Gemini | AI recommendations |
| SSLCommerz | Payment gateway |
| Multer | File uploads |
| file-type | File signature detection |

## Project Architecture

The backend follows a layered architecture.

```text
pixelmart-server/
├── scripts/
│   ├── testGemini.js
│   └── testRecommendations.js
├── src/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── services/
│   ├── utills/
│   ├── validators/
│   ├── app.js
│   └── server.js
├── .env.example
├── package.json
└── README.md
```

### Main layers

- **Config:** Database, authentication, Supabase, collection initialization, and indexes.
- **Routes:** Defines API endpoints and applies middleware.
- **Controllers:** Handles incoming requests and outgoing responses.
- **Services:** Contains business logic and database operations.
- **Middleware:** Authentication, authorization, file uploads, validation, and error handling.
- **Validators:** Validates request bodies, parameters, and query strings.

## Getting Started

### Prerequisites

- Node.js
- npm
- MongoDB database (MongoDB Atlas recommended)
- Supabase project
- Google Gemini API key
- SSLCommerz merchant credentials for payment functionality

### Installation

Clone the repository:

```bash
git clone https://github.com/Soha-Tabassom-Supre/pixelmart-server.git
```

Navigate into the project:

```bash
cd pixelmart-server
```

Install dependencies:

```bash
npm install
```

Create your environment file:

```bash
cp .env.example .env
```

On Windows PowerShell, you can use:

```powershell
Copy-Item .env.example .env
```

Configure the environment variables before starting the application.

### Run Locally

Development mode:

```bash
npm run dev
```

Production mode:

```bash
npm start
```

The default backend port is `5000`.

Check the API:

```http
GET /
```

Expected response:

```json
{
  "message": "PixelMart API is running!"
}
```

## Environment Variables

Configure the following variables in your `.env` file.

| Variable | Description |
|---|---|
| `PORT` | Backend server port |
| `MONGODB_URI` | MongoDB connection URI |
| `DB_NAME` | MongoDB database name |
| `BETTER_AUTH_SECRET` | Better Auth secret |
| `BETTER_AUTH_URL` | Backend authentication URL |
| `FRONTEND_URL` | Allowed frontend origin |
| `GOOGLE_CLIENT_ID` | Google OAuth client ID |
| `GOOGLE_CLIENT_SECRET` | Google OAuth client secret |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SECRET_KEY` | Supabase server-side secret key |
| `GEMINI_API_KEY` | Google Gemini API key |
| `GEMINI_MODEL` | Gemini model name |
| `SSLCOMMERZ_STORE_ID` | SSLCommerz merchant store ID |
| `SSLCOMMERZ_STORE_PASSWORD` | SSLCommerz merchant password |
| `SSLCOMMERZ_IS_LIVE` | Enables live payment mode when set to `true` |
| `PAYMENT_CALLBACK_BASE_URL` | Public backend URL used for payment callbacks |

Google OAuth credentials are needed if Google sign-in is enabled. Gemini and SSLCommerz credentials are needed for their respective features.

Never commit your actual `.env` file or expose secret credentials.

## Authentication and Authorization

PixelMart uses Better Auth with MongoDB.

Supported authentication methods:

- Email and password
- Google OAuth

The backend also uses the Better Auth JWT plugin. Protected API requests are authenticated using JWT bearer tokens.

Include the authorization header when accessing protected endpoints:

```http
Authorization: Bearer YOUR_JWT_TOKEN
```

### User Roles

| Role | Permissions |
|---|---|
| Buyer | Browse products, manage cart, purchase products, download purchases, and submit reviews |
| Seller | Manage products, view sales, earnings, and customer reviews |
| Admin | Manage users, sellers, products, categories, payments, and reviews |

Seller accounts must be approved and active before accessing seller management functionality.

### Account Statuses

- `active`
- `blocked`

### Seller Application Statuses

- `not_applied`
- `pending`
- `rejected`
- `active`
- `suspended`

## API Documentation

All API endpoints are prefixed with `/api`, except the root health endpoint.

### Authentication

Authentication routes are handled by Better Auth.

```text
/api/auth/*
```

### Public Product Routes

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/products` | Browse approved products |
| GET | `/api/products/:productId` | Get public product details |
| GET | `/api/categories` | Get active categories |
| GET | `/api/categories/:categoryId` | Get category details |

### Seller Routes

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/sellers/apply` | Apply for seller account |
| POST | `/api/products` | Create a product |
| GET | `/api/products/my-products` | Get seller products |
| GET | `/api/products/my-products/:productId` | Get seller product details |
| PATCH | `/api/products/:productId` | Update a product |
| PATCH | `/api/products/:productId/archive` | Archive a product |
| GET | `/api/seller/dashboard` | Seller dashboard |
| GET | `/api/seller/sales` | Seller sales |
| GET | `/api/seller/earnings` | Seller earnings |
| GET | `/api/seller/reviews` | View product reviews |
| GET | `/api/orders/seller-orders` | View orders containing the seller's products |

Seller product management and dashboard endpoints require an authenticated, active seller account.

### Buyer Routes

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/cart` | Get shopping cart |
| POST | `/api/cart` | Add product to cart |
| PATCH | `/api/cart/items/:productId` | Update cart quantity |
| DELETE | `/api/cart/items/:productId` | Remove cart item |
| DELETE | `/api/cart` | Clear cart |
| POST | `/api/orders` | Create an order |
| GET | `/api/orders/my-orders` | View buyer orders |
| GET | `/api/orders/my-orders/:orderId` | View order details |
| GET | `/api/buyer/dashboard` | Buyer dashboard |
| GET | `/api/downloads/history` | Download history |
| GET | `/api/downloads/:productId` | Download purchased product |
| POST | `/api/reviews` | Submit a review |
| GET | `/api/reviews/my-reviews` | View buyer reviews |
| GET | `/api/reviews/product/:productId` | View product reviews |
| PATCH | `/api/reviews/:reviewId` | Update a review |
| DELETE | `/api/reviews/:reviewId` | Delete a review |
| GET | `/api/reviews/product/:productId` | View product reviews |
Buyer-only endpoints require authentication and the buyer role.

### Admin Routes

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/admin/seller-applications/pending` | View pending seller applications |
| PATCH | `/api/admin/seller-applications/:userId/approve` | Approve seller |
| PATCH | `/api/admin/seller-applications/:userId/reject` | Reject seller |
| GET | `/api/admin/users` | View users |
| PATCH | `/api/admin/users/:userId/block` | Block user |
| PATCH | `/api/admin/users/:userId/unblock` | Unblock user |
| PATCH | `/api/admin/users/:userId/role` | Update user role |
| GET | `/api/admin/dashboard` | Admin dashboard |
| GET | `/api/admin/products/pending` | View pending products |
| GET | `/api/admin/products` | Manage products |
| PATCH | `/api/admin/products/:productId/approve` | Approve product |
| PATCH | `/api/admin/products/:productId/reject` | Reject product |
| PATCH | `/api/admin/products/:productId/featured` | Update featured status |
| POST | `/api/categories` | Create category |
| PATCH | `/api/categories/:categoryId` | Update category |
| PATCH | `/api/categories/:categoryId/deactivate` | Deactivate category |
| PATCH | `/api/categories/:categoryId/reactivate` | Reactivate category |
| GET | `/api/categories/admin/all` | View all categories |
| GET | `/api/orders/admin` | View all orders |
| GET | `/api/orders/admin/:orderId` | View order details |
| GET | `/api/payments/admin` | View payment records |
| GET | `/api/admin/reviews` | Manage reviews |
| PATCH | `/api/admin/reviews/:reviewId/visibility` | Update review visibility |

All admin endpoints require authentication and the admin role.

### Payment Routes

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/payments/initiate` | Initiate SSLCommerz payment |
| POST | `/api/payments/success` | Handle payment success callback |
| POST | `/api/payments/fail` | Handle payment failure callback |
| POST | `/api/payments/cancel` | Handle payment cancellation callback |
| POST | `/api/payments/ipn` | Handle payment notification |
| GET | `/api/payments/admin` | Admin payment records |

Payment initiation is restricted to buyers. Gateway callbacks are public endpoints and payment results are verified against SSLCommerz before completing an order.

### AI Recommendation Routes

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/ai/recommendations` | Generate product recommendations |

The recommendation service uses Google Gemini and validates recommended product IDs against actual approved products before returning results.

Example request:

```json
{
  "query": "Recommend useful dashboard templates"
}
```

### Homepage Routes

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/home/featured-products` | Featured products |
| GET | `/api/home/trending-products` | Trending products |
| GET | `/api/home/featured-creators` | Featured creators |
| GET | `/api/home/customer-reviews` | Customer reviews |

### User Routes

| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/users/me` | Get current user profile |
| PATCH | `/api/users/me` | Update current user profile |

## Database

PixelMart uses MongoDB.

### Collections

The application uses the following collections:

- `users`
- `products`
- `categories`
- `orders`
- `payments`
- `reviews`
- `carts`
- `downloadHistory`

Collections and database indexes are initialized during server startup. Some collections are created automatically when their indexes are created.

The payment workflow uses MongoDB transactions. Use a MongoDB deployment that supports transactions.

## File Storage

Supabase Storage is used for product files and media.

The application uses two storage buckets:

- `pixelmart-public-assets` — publicly accessible product media.
- `pixelmart-private-products` — private digital product files.

Private downloads use signed URLs rather than exposing permanent public file links. Download access is checked by the backend.

## Payment Integration

PixelMart integrates SSLCommerz for payments in Bangladeshi Taka (BDT).

The payment workflow includes:

1. Buyer initiates payment for an eligible order.
2. Backend creates a payment record.
3. Buyer is redirected to SSLCommerz.
4. SSLCommerz sends a callback or IPN notification.
5. Backend verifies the transaction with SSLCommerz.
6. Successful payments update the payment and order records.
7. Eligible cart items are removed after successful checkout.

The application supports sandbox and live payment modes.

## AI Product Recommendations

Google Gemini powers the AI Product Curator.

The recommendation workflow:

1. Receives a buyer's natural-language query.
2. Retrieves eligible approved products.
3. Uses Gemini to generate recommendations.
4. Validates recommended product IDs.
5. Returns recommendations linked to actual marketplace products.

The model can be configured using `GEMINI_MODEL`.

## Error Handling and Validation

- Zod validates request data.
- Authentication middleware verifies protected requests.
- Role-based middleware restricts access.
- Seller status middleware protects seller functionality.
- Upload middleware validates uploaded files.
- Centralized error handling manages API errors.

## Deployment

The backend is deployed on Render.

For deployment:

1. Connect the GitHub repository to Render.
2. Configure the environment variables in the Render dashboard.
3. Set the build command to `npm install`.
4. Set the start command to `npm start`.
5. Configure `FRONTEND_URL` with the deployed frontend origin.
6. Configure `BETTER_AUTH_URL` and `PAYMENT_CALLBACK_BASE_URL` with the public backend URL.
7. Verify MongoDB and Supabase connectivity.
8. Test the root endpoint after deployment.

## Repository

GitHub: https://github.com/Soha-Tabassom-Supre/pixelmart-server

---

**PixelMart Backend** — Powering a marketplace for digital creators and buyers.