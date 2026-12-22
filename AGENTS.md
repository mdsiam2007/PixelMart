# PixelMart Client — Engineering & Security Rules (Muse AI)

You are building the **PixelMart** frontend in Next.js (App Router) with TypeScript. Follow every rule below strictly before opening your PR to `main`.

## 1. Tech Stack & Updated Packages
- **Framework**: Next.js (App Router, latest stable), React, TypeScript (strict mode).
- **UI & Styling**: Tailwind CSS + Shadcn UI (or HeroUI) with a cohesive, recruiter-grade visual design. Avoid generic template layouts ("gobindo design"). Ensure strong color contrast, uniform card heights/widths, consistent image aspect ratios, and full mobile/tablet/desktop responsiveness.
- **Validation**: **Zod** is mandatory for all forms (registration, login, seller application, add/edit product, checkout/coupon, reviews, profile updates) and API payload validation.
- **Authentication**: Better Auth client (`better-auth/react`) configured for email/password and Google social login.
- **Motion**: `framer-motion` (or `motion`) for subtle viewport entrance transitions and card/button hover effects. Keep animations smooth and non-intrusive.
- **Icons**: `lucide-react` — **always use the new X logo** instead of the old Twitter bird.
- **Charts**: `recharts` (or equivalent) for Seller and Admin dashboard analytics using real backend aggregation data only (no hardcoded/dummy chart data).

## 2. Non-Negotiable Security & Auth Rules
- **Reload Safety**: Logged-in users must **never** be redirected to `/login` when reloading any private route (`/dashboard/*`, `/checkout`, `/become-seller`, `/profile`). Wait for the Better Auth session check to resolve before redirecting.
- **Route Protection**: Protect `/dashboard/buyer/*`, `/dashboard/seller/*`, and `/dashboard/admin/*` by role. Render only navigation and data allowed for the authenticated role.
- **Guest Purchase Redirect**: If a guest clicks Buy Now or Add to Cart on Product Details, redirect to `/login?redirect=<intended-path>` and return them to the product or checkout flow after login.
- **Blocked Users**: If the backend returns `403` for a blocked account, sign out or display a clear blocked-account notice and prevent authenticated actions.
- **No Secrets in Client**: Only `NEXT_PUBLIC_*` variables may be accessed in client components. Never commit `.env` or `.env.local`.
- **No Email Verification / Forgot Password**: Per assignment rules, do not implement email verification or forgot-password flows.

## 3. Git & Delivery Rules
- Work on feature branches and submit a clean Pull Request to `main`.
- Include **at least 20 meaningful commits** with descriptive messages on the client repository.
- Update `README.md` with the final live URL, key features, and all installed npm packages.
- Verify `npm run build` and `npm run lint` pass with zero errors before opening the PR.
