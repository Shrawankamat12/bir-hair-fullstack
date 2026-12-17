# B.I.R Hair — Backend (Node + Express + MongoDB)

Yeh backend `bir-hair` React frontend ko dynamic banane ke liye REST API deta hai.

## Setup
```bash
cd bir-hair-backend
npm install
cp .env.example .env   # MONGO_URI, JWT_SECRET set karo
npm run seed            # categories + admin user (admin@birhair.com / Admin@123) create karta hai
npm run dev              # nodemon se server start (default port 5000)
```
Business-logic tests: `npm test`.

## Folder Structure
```
bir-hair-backend/
├── server.js                 # entry point
├── .env.example
├── src/
│   ├── app.js                 # express app, middleware, route mounting
│   ├── config/
│   │   └── db.js              # mongoose connection
│   ├── models/                # mongoose schemas
│   │   ├── Product.js
│   │   ├── Category.js
│   │   ├── User.js             (customer + admin/staff roles)
│   │   ├── Order.js
│   │   ├── Cart.js
│   │   ├── Wishlist.js
│   │   ├── Review.js
│   │   ├── Blog.js
│   │   ├── Testimonial.js
│   │   ├── Faq.js
│   │   ├── Banner.js           (home hero / promo strips)
│   │   ├── Coupon.js
│   │   ├── ContactMessage.js
│   │   ├── WholesaleInquiry.js
│   │   └── Newsletter.js
│   ├── controllers/            # business logic, 1 file per resource
│   ├── routes/
│   │   ├── index.js             # mounts all public + customer routes
│   │   ├── *.routes.js          # public/customer routes
│   │   └── admin/                # admin-only routes (protect + adminOnly)
│   │       ├── index.js
│   │       └── *.routes.js
│   ├── middleware/
│   │   ├── auth.middleware.js    # JWT protect
│   │   ├── admin.middleware.js   # role check
│   │   ├── upload.middleware.js  # multer image upload
│   │   ├── videoUpload.middleware.js # protected MP4/WebM/MOV upload
│   │   └── error.middleware.js
│   ├── utils/
│   │   ├── generateToken.js
│   │   ├── generateOrderNumber.js
│   │   ├── apiFeatures.js        # filter/search/sort/paginate helper
│   │   └── seed.js
│   └── uploads/                  # uploaded product/blog/banner images
```

## API Overview (base: `/api/v1`)

Public (frontend consumes these for Home/Shop/ProductDetail/Blog/FAQ/Contact/Wholesale pages):
- `GET /products` — filters: `?category=&texture=&hairType=&price[gte]=&price[lte]=&sort=&search=&page=&limit=`
- `GET /products/:idOrSlug`
- `GET /products/badge/:badge` — Bestseller | New | Trending | Editor's Pick
- `GET /categories`
- `GET /blogs`, `GET /blogs/:slug`
- `GET /testimonials`
- `GET /faqs`
- `GET /banners?placement=home-hero`
- `POST /coupons/apply`
- `POST /contact`
- `POST /wholesale`
- `GET /payments/options`
- `GET /site-content`
- `GET /reviews/product/:productId`, `POST /reviews`

Auth:
- `POST /auth/register`, `POST /auth/login`, `POST /auth/admin-login`, `GET /auth/me`, `POST /auth/logout`

Customer (JWT cookie/token required):
- `GET|POST|PUT|DELETE /cart`
- `GET /wishlist`, `POST /wishlist/toggle`
- `POST /orders` (sign-in required), `GET /orders/my`, `GET /orders/:id` (account orders are owner-only)
- `GET /payments/orders/:orderNumber`, `POST /payments/orders/:orderNumber/reference` (owner-only; references remain awaiting verification)
- `PUT /users/profile`, `POST|PUT|DELETE /users/addresses`

Admin panel (JWT + role=admin/staff, base `/api/v1/admin`):
- `/admin/dashboard` — stats for dashboard cards
- `/admin/products`, `/admin/categories` — full CRUD
- `/admin/orders` — list + update status/tracking
- `/admin/users` — manage customers/staff
- `/admin/blogs`, `/admin/testimonials`, `/admin/faqs`, `/admin/banners`, `/admin/coupons` — CMS CRUD
- `/admin/reviews` — approve/delete
- `/admin/contact-messages`, `/admin/wholesale-inquiries` — lead management
- `/admin/upload` — image upload (multipart `image` field)
- `/admin/media/video` — video upload (multipart `video` field; MP4/WebM/MOV, max 100 MB)
- `/admin/site-content` — update CMS, wholesale/MOQ, dropshipping, reels, WhatsApp and page content
- `/admin/settings` — payment links, currencies, conversion rate and payment availability

## USD checkout setup

The supplied PayPal and Hold LLC/Airwallex links and PayPal's 8.5% fee are the initial Settings defaults. Catalog prices are currently stored in INR; the default conversion is $0.012 per INR and can be changed in Admin → Settings. An administrator should verify the rate before accepting orders. Checkout remains unavailable when a required conversion rate is missing or invalid. The backend recalculates order prices, discounts, shipping, tax and totals from current catalog/settings data and reserves available stock. Orders and external payments remain pending until the payment is verified; submitting a payment reference does not mark an order paid.

Video uploads use the existing protected Admin Media API. Cloudinary uses its video resource type when configured; otherwise files are stored under `src/uploads/videos`. Set the same optional Cloudinary credentials described in `.env.example` for persistent production media storage.

## Frontend integration notes
- Replace static imports from `src/data/products.js` with `fetch`/`axios` calls to the endpoints above.
- `StoreContext.jsx` cart/wishlist logic should call `/cart` and `/wishlist` instead of local `useState` once a user is logged in (keep guest cart in localStorage as fallback if desired).
- `Checkout.jsx` should POST to `/orders`, then redirect to `/order-confirmation` using the returned `orderNumber`.
