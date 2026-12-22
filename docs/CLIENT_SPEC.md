# PixelMart Client Specification

See [AGENTS.md](../AGENTS.md) for engineering, Zod, security, and git rules.

## 1. Environment Variables
Copy `.env.example` to `.env.local` for local development:
- `NEXT_PUBLIC_API_URL`: Express backend base URL (e.g. `http://localhost:5000/api`)
- `NEXT_PUBLIC_BETTER_AUTH_URL`: Better Auth base URL (e.g. `http://localhost:5000`)
- `NEXT_PUBLIC_SITE_URL`: Public frontend URL (e.g. `http://localhost:3000`)
- `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`: Stripe publishable key for checkout

## 2. Layout & Navigation Shell
- **Public Shell**: Consistent Header (Navbar), Dynamic Content, Footer.
  - **Navbar**: PixelMart logo & name, Home (`/`), Explore Products (`/explore`), Become a Seller (`/become-seller`), Login & Register (guests), role-based Dashboard link + Logout (authenticated users).
  - **Footer**: Logo & short description, quick links, contact info & social links (**new X logo**, no Twitter bird), Privacy Policy (`/privacy`), Terms & Conditions (`/terms`), copyright.
- **Dashboard Shell**: Responsive sidebar, top navigation, user profile section, page title, role-filtered links. Full-width layout with charts and tables.
- **Global Fallback Pages**:
  - `app/loading.tsx` (clean loading state)
  - `app/error.tsx` (recoverable error boundary)
  - `app/not-found.tsx` (404 Not Found)
  - `app/unauthorized/page.tsx` (401/403 Unauthorized)

## 3. Public Pages
1. **Home (`/`)**:
   - **Hero / Banner**: Marketplace value proposition, visual preview of different digital asset types (UI kits, templates, source code, graphics, ebooks), reusable search bar (searches name, creator, software, asset type; submits to `/explore?search=...`), and CTA to Explore Products.
   - **Featured Products**: 6 approved products from backend (`limit=6`). Card shows thumbnail, name, category, price, discount price (if any), seller name, rating, and View Details button.
   - **Trending Products**: Approved products sorted by `totalSales`.
   - **Featured Creators**: Selected Sellers with profile image, display name, and published product count.
   - **Why Choose PixelMart**: Secure purchases, instant downloads, creator-friendly selling tools, transparent product info.
   - **Customer Reviews**: At least 4 genuine product reviews (reviewer name, rating, comment, associated product).
   - **2+ Extra Sections**: e.g., **Recently Added Products** and **How It Works** (plus optional Become a Seller CTA).
   - **Animations**: Smooth Framer Motion viewport entrance and subtle card/button hover transitions.
2. **Explore Products (`/explore`)**:
   - Uniform responsive grid with equal card heights and image aspect ratios.
   - **Backend-driven URL-synced Search, Filters, Sort & Pagination**:
     - Search: `search` (name, description, tags)
     - Filters: `category`, `minPrice`, `maxPrice`, `rating`, `fileType`
     - Sort: `price_asc`, `price_desc`, `recent`, `best_selling`
     - Pagination: `page`, `limit`, displaying total results, current page, total pages, and page navigation.
   - Clear empty state when no products match.
3. **Product Details (`/products/[id]`)**:
   - Name, category, short & full description, thumbnail & preview images, regular & discount price, seller name & public profile link (`/sellers/[id]` with verified badge if approved), rating & verified customer reviews, file type, file size, tags, last-updated info.
   - Actions: **Buy Now**, **Add to Cart**, **Add to Wishlist** (Optional 1), **Add to Compare** (Optional 2, max 3).
   - **Reviews**: Display verified purchaser reviews. Eligible Buyers can submit 1 review per purchased product, and edit/delete their own review. Sellers cannot review their own products.
4. **Product Comparison (`/compare`)** *(Optional 2)*:
   - Side-by-side comparison of up to 3 products (price, discount price, category, file type, file size, rating, seller).
5. **Static Pages**: `/about`, `/contact`, `/privacy`, `/terms`.
6. **Auth Pages**:
   - `/register`: Zod-validated Name, Email, Profile Photo (URL or imgbb upload), Password (`>= 6` chars, `>= 1` uppercase, `>= 1` lowercase). Buyer role by default. Clear error messages, success toast/SweetAlert, link to `/login`.
   - `/login`: Email/password + Google social login. Redirects to intended route (`?redirect=...`) or role-appropriate dashboard. Link to `/register`.

## 4. Protected & Checkout Pages
- **Become a Seller (`/become-seller`)**: Logged-in Buyers submit Store Name, Store Description, and supporting details (Zod-validated), and view their status (`Pending`, `Approved`, `Rejected`).
- **Checkout (`/checkout`)**: Cart items, **Coupon Code input** *(Optional 3)* validated via backend, Order Summary (Subtotal, Applicable Discount, Final Amount), and payment initiation via backend.
- **Payment Result Pages**: `/payment/success`, `/payment/failed`, `/payment/cancelled`.

## 5. Role Dashboards (Real Database Data Only)
### A. Buyer Dashboard (`/dashboard/buyer`)
- **Overview**: Total purchases, total spent, downloadable products count, total reviews, recent purchases, recently accessed downloads.
- **`/dashboard/buyer/purchases`**: Orders table (Order ID, Date, Products, Total, Payment Status, Order Status), order details modal/page, **secure download button**, and **Product Update Notifications** *(Optional 5)* badge/notes when a purchased product is updated.
- **`/dashboard/buyer/reviews`**: Create (for purchased products), update, and delete own reviews.
- **`/dashboard/buyer/wishlist`** *(Optional 1)*: View and remove saved approved products.
- **`/dashboard/buyer/profile`**: View/update Name, Profile Image, Phone, Bio (Role and Account Status are read-only).

### B. Seller Dashboard (`/dashboard/seller`)
- **Overview**: Total/approved/pending/rejected products, total sales, estimated earnings, average rating, monthly sales & earnings charts, best-selling products list.
- **`/dashboard/seller/products/add`**: Zod-validated form (Product Name, Category dropdown from active categories, Short & Full Description, Thumbnail, Preview Images, Digital Product File stored privately with storage key, Regular Price, optional Discount Price, Tags, File Type, File Size). Saved as `Pending`.
- **`/dashboard/seller/products`**: Seller's products table (Name, Category, Price, Sales, Rating, Status, Created Date). View, Update (important changes reset status to `Pending`), Archive/Delete, and display Admin rejection reason.
- **`/dashboard/seller/sales`**: Order items for seller's products (Order ID, Product, Date, Quantity, Gross Sale, 10% Commission, 90% Net Earnings).
- **`/dashboard/seller/earnings`**: Total gross sales, 10% platform commission, 90% net earnings, verified paid earnings history.
- **`/dashboard/seller/reviews`**: Read-only reviews for seller's products with product and rating filters.
- **`/dashboard/seller/profile`**: Update bio, contact, profile image; submit **Seller Verification** request *(Optional 4)*; preview public seller profile.

### C. Admin Dashboard (`/dashboard/admin`)
- **Overview**: Total users, sellers, buyers, products, pending approvals, orders, verified gross revenue; charts for monthly sales/revenue, user registrations, and product category distribution.
- **`/dashboard/admin/users`**: Table (Name, Email, Role, Account Status, Registration Date). Actions: View, Change Role (`buyer` | `seller` | `admin`), Block/Unblock (cannot demote/block sole active Admin).
- **`/dashboard/admin/sellers`**: Review Seller applications (Approve -> auto-upgrades role to `seller`, or Reject) and **Seller Verification** requests *(Optional 4)*.
- **`/dashboard/admin/products`**: All products (`Pending`, `Approved`, `Rejected`, `Archived`). View, Approve, Reject (with required reason), Archive, Delete.
- **`/dashboard/admin/orders`**: All orders, search by Order ID or Buyer Email, filter by status, view details (no manual mark-as-paid action).
- **`/dashboard/admin/payments`**: Transaction ID, Order ID, Buyer, Gateway, Amount, Status, Validation Date. Search by Transaction ID, filter by status, audit details without sensitive secrets.
- **`/dashboard/admin/reviews`**: All reviews with Remove action requiring a moderation reason.
- **`/dashboard/admin/coupons`** *(Optional 3)*: Create/manage coupons (code, discount rule, expiry date, usage limit).

## 6. AI Product Recommendation Feature (Mandatory)
- Integrate an AI recommendation widget/assistant (accessible from Home / Explore / Navbar) that sends natural-language user queries to the Express backend AI endpoint.
- Display loading skeletons/spinners while waiting, render recommended product cards linking to Product Details, and show graceful error feedback if the AI service fails.
