# PixelMart — Digital Product Marketplace (Client)

PixelMart is a multi-vendor digital product marketplace where independent
creators publish and sell digital assets (website templates, UI kits, source
code, graphics, e-books, presentation templates and illustrations), and
buyers discover, purchase and securely download them. This repository is the
Next.js client for Programming Hero Assignment 10 (web-14).

## Live URL

- **Live Site**: https://pixelmart-psi.vercel.app
- **Live Server API**: https://pixelmart-server-six.vercel.app
  (health check: https://pixelmart-server-six.vercel.app/api/health)
- **Client Repository**: https://github.com/mdsiam2007/PixelMart
- **Server Repository**: https://github.com/mdsiam2007/PixelMart_Server

## Key Features

- Recruiter-grade cream/ink/violet/coral design with a pixel-grid logo,
  premium gradient pill buttons, filled View Details buttons with arrow
  chips, uniform product cards and full responsiveness down to small phones
- Public marketplace: animated hero with reusable search, featured (6),
  trending and recently added products, featured creators, why-choose,
  real customer reviews, how-it-works and become-a-seller sections
- Explore page with realtime (debounced, no Apply button) URL-synced
  backend search, category/price/rating/file type filters, four sort
  orders and pagination working together
- Product details with preview gallery, seller profile, verified reviews,
  Buy Now / Add to Cart / Wishlist / Compare (max 3) actions
- Better Auth email/password registration and login plus credential-ready
  Google social login; new accounts are Buyers, sellers are approved by an
  admin through the Become a Seller application flow
- Reload-safe private routes and role guards for Buyer, Seller and Admin
  dashboards; blocked accounts see a clear notice
- Cart with localStorage persistence, coupon entry and a Stripe /
  SSLCommerz gateway selector at checkout; payment is initiated and
  verified by the Express backend
- Buyer dashboard: overview, purchases with secure downloads and product
  update notifications, reviews, wishlist and profile
- Seller dashboard: aggregation overview with charts, add/edit/archive
  products with multi-image drag-and-drop preview upload (through the
  backend ImgBB proxy), sales, 10% commission / 90% net earnings, reviews,
  profile and seller verification requests
- Admin dashboard: aggregation overview with revenue/registration/category
  charts, user role/block management, seller application and verification
  decisions, product approval with rejection reasons, order/payment
  monitoring, review moderation and coupon management
- Mandatory AI product recommendations through the backend
  (`POST /api/ai/recommend`) with loading skeletons and graceful errors,
  a floating AI assistant chatbot with a dedicated `/ai-assistant` page,
  and a seller "Generate with AI" description generator in the product
  form (`POST /api/ai/product-description`) that writes the short/full
  description and tags from the product name
- Dark mode with saved/system preference applied before first paint (no
  flash), right-side mobile drawer and a logged-in mobile bottom
  navigation (Home, Wishlist, Store, Compare, Profile)
- Zod validation on every form, Framer Motion entrance/hover animation,
  skeleton, empty and error states throughout; the UI stays usable when
  the API is temporarily unreachable

## Tech Stack & Packages

- `next` ^16.5.3 (App Router), `react` ^19.3.1, `react-dom` ^19.3.1
- `typescript` ^5.9.3 (strict), `tailwindcss` ^4.3.5,
  `@tailwindcss/postcss` ^4.3.5
- `better-auth` ^1.7.31, `zod` ^4.6.7
- `framer-motion` ^15.0.3, `lucide-react` ^1.95.0, `recharts` ^3.11.3
- `sonner` ^2.0.8 (toasts), `clsx` ^2.1.1
- Dev: `eslint` ^10.17.0, `eslint-config-next` ^16.5.3,
  `@types/node` ^26.6.12, `@types/react` ^19.3.4,
  `@types/react-dom` ^19.3.0

## Environment Variables

Copy `.env.example` to `.env.local` and fill in your values. Only
`NEXT_PUBLIC_*` variables are used in the client; never commit secrets.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Express API base URL including `/api`, e.g. `http://localhost:5000/api` |
| `NEXT_PUBLIC_BETTER_AUTH_URL` | Better Auth server origin, e.g. `http://localhost:5000` |
| `NEXT_PUBLIC_SITE_URL` | Public client URL, e.g. `http://localhost:3000` |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Optional; hosted Stripe Checkout is initiated by the server |

Google login, Stripe, SSLCommerz, MongoDB and AI credentials live only in
the server environment. When Google credentials are absent on the server,
email/password login keeps working and the Google button shows a clear
error instead of breaking the page.

## Setup

```bash
npm install
cp .env.example .env.local   # then edit values
npm run dev                  # http://localhost:3000
```

The Express server (separate repository) must be running and seeded for
live data, authentication, checkout and dashboards.

## Scripts

```bash
npm run dev        # development server
npm run build      # production build
npm run start      # serve the production build
npm run lint       # ESLint
npm run typecheck  # TypeScript strict check
```
