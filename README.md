# CatalogVault — Product Catalog & Image Management System

A full-stack Product Catalog and High-Resolution Image Management System built with React, Vite, Tailwind CSS, Node.js, Express, MongoDB, Mongoose, Multer, Cloudinary, and Archiver.

Designed for a **single administrator** to organize, manage, edit, view, and download products and high-resolution product imagery—without shopping carts, checkout flows, or customer accounts.

---

## Features

- **Single-Administrator Authentication**: Secure login/logout with `bcrypt` password hashing and HTTP-only JWT cookies. No public registration.
- **Dashboard Overview**: Live metrics for Total Products, Total Categories, Total Uploaded Images, and Recently Added Products, plus recent upload activity and category breakdown.
- **Comprehensive Product Management**:
  - Full product metadata (name, SKU, brand, category, short/full descriptions, optional reference price, tags, manufacturer, model number, material, color, weight, dimensions, size, availability status).
  - **Dynamic Custom Specifications**: Unlimited key-value specification pairs.
- **Multiple High-Resolution Image Management (Cloudinary)**:
  - Drag-and-drop multi-image uploader supporting JPG, JPEG, PNG, and WEBP (up to 15 MB per image, 20 per batch).
  - Pre-upload previews, individual removal before saving, primary/featured image selection, upload progress indicator.
  - Preserves original image quality and filenames.
  - Add or delete individual images on existing products (deletes both from MongoDB and Cloudinary).
- **Search, Filter, Sort & Views**:
  - Search by product name or SKU, filter by category and upload date range, sort newest/oldest/name, pagination, and Grid/Table view toggle.
- **Product Details & Lightbox Gallery**:
  - Main image preview, thumbnail strip, keyboard-navigable full-screen lightbox (`ArrowLeft`, `ArrowRight`, `Escape`), image count indicator.
- **Image & Catalog Downloads**:
  - Individual original-quality image download preserving original filename.
  - **Download All (ZIP)** archive generation via `archiver` preserving original filenames.
  - **Export CSV** for catalog records.
- **Category Management**: Create, edit, view product counts, and safely prevent deletion of categories in use.

---

## Folder Structure

```text
product-catalog-system/
├── backend/
│   ├── config/          # Env, MongoDB connection, Cloudinary setup
│   ├── controllers/     # Auth, Product, Category, Dashboard controllers
│   ├── middleware/      # JWT auth, Multer upload, validation, error handler
│   ├── models/          # Admin, Category, Product Mongoose schemas
│   ├── routes/          # Express API routes
│   ├── scripts/         # Administrator seed script
│   ├── services/        # Cloudinary & ZIP archive streaming services
│   ├── tests/           # Automated API integration tests
│   ├── utils/           # Slugify, CSV export, AppError
│   ├── .env.example
│   ├── app.js
│   ├── package.json
│   └── server.js
└── frontend/
    ├── src/
    │   ├── components/  # Gallery, Lightbox, Uploader, Cards, Table, Modals
    │   ├── context/     # AuthContext
    │   ├── hooks/       # useAuth, useDebounce
    │   ├── layouts/     # Dark sidebar + top nav DashboardLayout
    │   ├── pages/       # Login, Dashboard, Products, Add/Edit/Details, Categories, Settings
    │   ├── services/    # Axios API clients & blob download helpers
    │   └── utils/       # Formatters & client-side file validators
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── tailwind.config.js
    └── vite.config.js
```

---

## Prerequisites

- **Node.js** v18+ (tested on Node v20)
- **MongoDB** (local MongoDB Community Server or MongoDB Atlas URI)
- **Cloudinary Account** (for image storage: Cloud Name, API Key, API Secret)

---

## Installation & Setup

### 1. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env` and set your environment variables:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/product_catalog_db

JWT_SECRET=replace_with_a_long_random_secret_string
JWT_EXPIRES_IN=7d
COOKIE_NAME=catalog_admin_token

CLIENT_URL=http://localhost:5173

CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
CLOUDINARY_FOLDER=product-catalog

# Administrator credentials used only by `npm run seed`
ADMIN_NAME=Catalog Administrator
ADMIN_EMAIL=admin@example.com
ADMIN_PASSWORD=ChangeMeStrongPassword123!
```

Seed the single administrator account into MongoDB:

```bash
npm run seed
```

Start the backend server:

```bash
npm run dev
```

The API will run at `http://localhost:5000`.

### 2. Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

The frontend will run at `http://localhost:5173` and proxy `/api` requests to `http://localhost:5000`.

---

## Running Tests & Production Build

### Backend Integration Tests

```bash
cd backend
npm test
```

### Frontend Production Build

```bash
cd frontend
npm run build
```

---

## Deployment Checklist

1. **Backend (Render / Railway / Fly.io / VPS)**:
   - Set `NODE_ENV=production`
   - Set `MONGODB_URI` to your production MongoDB Atlas connection string
   - Set a strong `JWT_SECRET`
   - Set `CLIENT_URL` to your deployed frontend URL (e.g., `https://catalog.yourdomain.com`)
   - Set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
   - Run `npm run seed` once via a one-off job or shell with `ADMIN_EMAIL` / `ADMIN_PASSWORD` set
   - Start with `npm start`
2. **Frontend (Vercel / Netlify / Cloudflare Pages)**:
   - Set `VITE_API_URL=https://your-backend-domain.com/api`
   - Build command: `npm run build`
   - Output directory: `dist`
   - Configure SPA rewrite (`/* -> /index.html`)
