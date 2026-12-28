# CareSync Client

Web app for **CareSync**, a healthcare appointment platform. Patients find verified doctors, book a consultation slot and pay online; doctors manage their schedule and patients; admins verify doctors and oversee the platform.

This repository is the frontend only. The API lives in a separate repository: [CareSync_SERVER](https://github.com/nasifmustufakhan7220/CareSync_SERVER).

## Live deployment

| | URL |
| --- | --- |
| Live site | https://care-sync-client-xi.vercel.app |
| Live API | https://care-sync-server-two.vercel.app |

## Test credentials

Use these accounts on the live site.

| Role | Email | Password |
| --- | --- | --- |
| Admin | _to be added_ | _to be added_ |
| Doctor / Operator | _to be added_ | _to be added_ |
| Patient | _to be added_ | _to be added_ |

Payments run in the SSLCommerz **sandbox**, so no real money is charged. On the sandbox payment page choose any method and press **Success**, **Failed** or **Cancel** to test each result.

## Tech stack

- Next.js (App Router), React, TypeScript
- Tailwind CSS, shadcn/ui, Base UI
- Motion for animation, next-themes for light and dark mode
- Better Auth client, Zod form validation
- ImgBB for profile photo uploads

## Key features

**Public**
- Home page with doctor search, departments, top-rated doctors and a "How It Works" section
- Find Specialists with filters, sorting and pagination; doctor profiles with open slots and patient reviews
- Clinics & Departments, About Us and Contact pages (hotlines, map and support form)
- Light and dark theme, responsive from 360px

**Patient**
- Register or sign in with email or Google
- Book a slot and pay through SSLCommerz; pay again or cancel while a booking is unpaid
- My Appointments, Cancelled Appointments and Payment History with downloadable receipts
- View and download prescriptions, rate completed appointments
- AI Health Assistant chat

**Doctor / Operator**
- Create, edit and remove consultation slots
- Patient queue with each patient's symptoms and medical history, consultation progress, and digital prescriptions
- Analytics & Earnings
- Profile settings with medical license document upload

**Admin**
- Doctor verification with license document viewing, account activation and role management
- Global Overview Analytics, Transaction Audit
- Categories & Departments management, Support Tickets

## Local setup

**Requirements:** Node.js 20 or newer and a running [CareSync server](https://github.com/nasifmustufakhan7220/CareSync_SERVER) (by default on `http://localhost:5000`).

1. Clone and install:

   ```bash
   git clone https://github.com/nasifmustufakhan7220/CareSync_CLIENT.git
   cd CareSync_CLIENT
   npm install
   ```

2. Create a `.env` file in the project root (never commit this file):

   | Variable | Required | Purpose |
   | --- | --- | --- |
   | `NEXT_PUBLIC_BETTER_AUTH_URL` | Yes | URL the browser calls for `/api/*`. Use the client's own URL (locally `http://localhost:3000`) so requests go through the built-in proxy |
   | `API_PROXY_TARGET` | No | URL of the server that `/api/*` is forwarded to. Defaults to `http://localhost:5000`; set it when deploying |
   | `NEXT_PUBLIC_IMAGE_BB_API_KEY` | No | ImgBB API key for profile photo uploads. Without it, photo upload is unavailable |

   Only `NEXT_PUBLIC_` values reach the browser. Database, payment and AI secrets belong to the server, never here.

3. Start the app:

   ```bash
   npm run dev
   ```

   Open `http://localhost:3000`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Build for production |
| `npm start` | Run the production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Check TypeScript types |
