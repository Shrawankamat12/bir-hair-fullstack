# B.I.R Hair — Full Stack Project

Teen parts ek hi zip me:

```
bir-hair-fullstack/
├── bir-hair-frontend/     # aapka original React (Vite) storefront — Home, Shop, Cart, Checkout, Blog, etc.
├── bir-hair-backend/       # Node + Express + MongoDB REST API
└── bir-hair-admin/         # React (Vite) admin panel — products, orders, blogs, leads waghera manage karne ke liye
```

## Run order

**1. Backend (pehle ye start karo — API dono frontend/admin ko chahiye)**
```bash
cd bir-hair-backend
npm install
```
Copy `.env.example` to `.env` and set `MONGODB_URI` and `JWT_SECRET`.
```bash
npm run seed                # Only for a disposable/empty development database; it resets catalog content
npm run dev                 # http://localhost:5000
```

**2. Admin Panel**
```bash
cd bir-hair-admin
npm install
cp .env.example .env      # VITE_API_BASE_URL=http://localhost:5000/api/v1
npm run dev                 # http://localhost:5174
```

**3. Storefront (frontend)**
```bash
cd bir-hair-frontend
npm install
npm run dev                 # usually http://localhost:5173
```
Storefront categories, products, blog posts, site content, checkout and orders are connected to the backend APIs described in `bir-hair-backend/README.md`.

The storefront and Admin now use the backend CMS and payment APIs. Before enabling USD checkout, an administrator must enter a verified catalog-to-checkout conversion rate in Admin → Settings; the app deliberately blocks checkout instead of estimating one. Admin-managed videos upload through `/api/v1/admin/media/video` and require Cloudinary credentials for persistent production storage (otherwise local files are served from backend uploads).

## Detailed docs
- `bir-hair-backend/README.md` — sabhi models aur API routes ki full list
- `bir-hair-admin/README.md` — admin panel ke folders aur module mapping
