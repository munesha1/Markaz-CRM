# CRM-SaaS-Platform

Multi-tenant CRM SaaS platform (React + Vite, Node.js/Express, PostgreSQL) deployed on the
**AWS Free plan** for CSC-490 *Introduction to Cloud Computing*, Assignment 3.

- **Live URL:** `https://<your-distribution>.cloudfront.net` *(fill in after deployment)*
- **Cloud deployment guide:** [DEPLOYMENT.md](DEPLOYMENT.md) (architecture, 11 AWS services, step-by-step, clean-up)

## Features

Companies (tenants) · users & roles (Super Admin / Admin / Manager / Employee) · employees ·
customers · products · orders · invoices · calendar · tasks · file uploads to Amazon S3 ·
dashboard.

## Repository layout

```
backend/              Express API (port 3001)
  db/schema.sql       PostgreSQL tables (run with npm run db:init)
  modules/<feature>/  routes, controller, model per feature
frontend/             React app (Vite + Tailwind)
deploy/
  ec2/                EC2 user-data bootstrap, nginx, CloudWatch agent, SSM -> .env loader
  lambda/             S3-triggered upload notifier (Lambda -> SNS)
  cloudfront/         CloudFront Function for React Router deep links
  iam/                least-privilege IAM and bucket policies
  deploy-frontend.ps1 build + upload React app to S3, invalidate CloudFront
```

## Run locally

Prerequisites: Node.js 20+ and PostgreSQL 14+.

```powershell
# 1. Backend
cd backend
copy .env.example .env      # then edit DB_* and JWT_SECRET
npm install
npm run db:init             # creates all tables
npm run dev                 # http://localhost:3001  (health: /health)

# 2. Frontend (new terminal)
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

Open http://localhost:5173 → **Register company** to create a company and its admin, then log in.
Optional platform owner account: `npm run db:bootstrap-admin` (Super Admin).

File uploads need an S3 bucket: set `AWS_REGION` / `AWS_S3_BUCKET` in `.env` and have AWS
credentials available locally (`aws configure`). In AWS the EC2 instance role is used instead,
so **no access keys are ever stored in the code or in Git**.

## API

All endpoints are served at both `/<route>` and `/api/<route>` (CloudFront uses `/api`).
Authentication: `POST /api/users/login` → `Authorization: Bearer <token>`.

| Resource | Endpoints |
|---|---|
| Companies | `POST /companies/register`, `GET/POST /companies`, `GET/PUT/DELETE /companies/:id` |
| Users | `POST /users/login`, `POST /users/register`, `POST /users/change-password`, `GET /users` |
| CRM records | `GET/POST /customers`, `GET/PUT/DELETE /customers/:id` — same pattern for `employees`, `products`, `orders`, `invoices`, `calendar`, `tasks` |
| Files (S3) | `POST /files/upload` (form-data `file`), `GET /files`, `GET /files/:id/download`, `DELETE /files/:id` |
| Health | `GET /health` |

## Security notes

- `.env` files are git-ignored; production secrets live in AWS SSM Parameter Store (SecureString).
- The S3 buckets are private; downloads go through the authenticated API.
- The database is in a private subnet and only accepts connections from the backend's security group.

## Team

| Member | Registration no. | Services owned |
|---|---|---|
| Member A | | VPC, EC2, CloudWatch, Systems Manager |
| Member B | | RDS, S3, CloudFront |
| Member C | | IAM, Lambda, SNS, Budgets |
