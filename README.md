# 🇪🇹 Ethiopian AI-Powered Marketplace

A production-grade, full-stack Ethiopian marketplace platform with web, Android, and admin applications — enhanced by AI.

---

## Vision

> A trusted Ethiopian marketplace where buyers can discover products and services, and sellers can easily create, manage, promote, and sell listings using web and Android applications, enhanced by AI.

---

## Platform Overview

| Application | Technology | Purpose |
|---|---|---|
| Web | React + Vite + TypeScript + Tailwind | Buyer & Seller web app |
| Mobile | React Native + Expo + TypeScript | Android buyer & seller app |
| API | Node.js + Express + TypeScript + Prisma | Shared backend for all clients |
| Admin | React + Vite + TypeScript + Tailwind | Administration dashboard |

---

## Monorepo Structure

```
ethiopian-marketplace/
│
├── apps/
│   ├── web/          → React web application
│   ├── mobile/       → React Native / Expo Android app
│   ├── api/          → Node.js / Express backend API
│   └── admin/        → React admin dashboard
│
├── packages/
│   ├── types/        → Shared TypeScript types & interfaces
│   ├── validation/   → Shared Zod validation schemas
│   ├── config/       → Shared configuration constants
│   └── ui/           → Shared UI component primitives (web)
│
├── docs/
│   ├── architecture/ → System architecture documentation
│   ├── database/     → Database ER model & schema docs
│   ├── api/          → API conventions & endpoint reference
│   ├── ai/           → AI architecture & safety rules
│   └── deployment/   → Deployment & infrastructure guides
│
├── scripts/          → Database seed scripts, utilities
│
├── .env.example      → Environment variable reference
├── package.json      → Monorepo root (npm workspaces)
└── README.md
```

---

## Key Features

- 🌐 Responsive web marketplace
- 📱 Android application (Expo)
- 🖥️ Admin dashboard
- 🔐 Secure JWT authentication + RBAC
- 🏪 Seller profiles and dashboard
- 🛍️ Buyer browsing, favorites, orders
- 📦 Category-driven listings with dynamic attributes
- 🔎 Full-text and filtered search
- 💬 Buyer-seller real-time messaging
- 💳 Payment abstraction (Chapa, Telebirr ready)
- ⭐ Reviews and ratings
- 📍 Ethiopian location hierarchy (Region → City → Sub-city → Woreda)
- 📢 Promotions and featured listings
- 🛡️ Moderation and reporting
- 🤖 AI Listing Assistant, AI Buyer Assistant
- 🇪🇹 Amharic + English (i18n)
- 💰 Ethiopian Birr (ETB)
- 📈 Analytics dashboard

---

## Development Milestones

| Milestone | Description | Status |
|---|---|---|
| 0 | Architecture & Documentation | ✅ Complete |
| 1 | Backend Foundation | ✅ Complete |
| 2 | Identity & Authentication | ✅ Complete |
| 3 | Marketplace Core | ✅ Complete |
| 4 | Website MVP | ✅ Complete |
| 5 | Android MVP | ✅ Complete |
| 6 | Communication (Messaging) | ✅ Complete |
| 7 | Commerce (Orders & Payments) | ✅ Complete |
| 8 | Admin Dashboard | ✅ Complete |
| 9 | AI Features | ✅ Complete |
| 10 | Production Deployment | ✅ Complete |
| 11 | Trust, Moderation (Reports) & Promotions | ✅ Complete |

---

## Getting Started

See [docs/development.md](docs/development.md) for full local setup instructions.

### Prerequisites

- Node.js 20+
- PostgreSQL 15+
- pnpm 8+

### Quick Start

```bash
# Install dependencies
pnpm install

# Set up environment
cp .env.example apps/api/.env

# Run database migrations
cd apps/api && pnpm prisma migrate dev

# Start API
pnpm --filter api dev

# Start web
pnpm --filter web dev
```

---

## Documentation

| Document | Location |
|---|---|
| Architecture | [docs/architecture/architecture.md](docs/architecture/architecture.md) |
| Database Design | [docs/database/database.md](docs/database/database.md) |
| API Conventions | [docs/api/api.md](docs/api/api.md) |
| Authentication | [docs/architecture/authentication.md](docs/architecture/authentication.md) |
| AI Architecture | [docs/ai/ai.md](docs/ai/ai.md) |
| Payments | [docs/architecture/payments.md](docs/architecture/payments.md) |
| Deployment | [docs/deployment/deployment.md](docs/deployment/deployment.md) |
| Development Standards | [docs/architecture/development.md](docs/architecture/development.md) |

---

## Technology Stack

| Layer | Technology |
|---|---|
| Database | PostgreSQL 15 |
| ORM | Prisma |
| Backend | Node.js + Express + TypeScript |
| Web Frontend | React + Vite + TypeScript + Tailwind CSS |
| Mobile | React Native + Expo + TypeScript |
| State Management | TanStack Query |
| Routing (web) | React Router v6 |
| Validation | Zod |
| Auth | JWT + Refresh Tokens |
| File Storage | Cloudflare R2 / S3 (abstracted) |
| AI | Google Gemini / OpenAI (abstracted) |
| Cache (future) | Redis |
| Search (future) | Meilisearch / Typesense |

---

## Security

See [docs/architecture/authentication.md](docs/architecture/authentication.md) for security implementation details.

---

## License

Proprietary — Ethiopian Marketplace Platform.
