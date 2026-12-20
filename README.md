# ERP System — ASP.NET Core 8 Web API

A full-stack ERP system: **ASP.NET Core 8 API** (EF Core, ASP.NET Identity + JWT, layered architecture) with an **Angular 20 frontend** (standalone components, routing/guards, HTTP interceptors, reactive forms). It demonstrates the patterns a Junior→Mid-level full-stack .NET developer is expected to know: repository + unit-of-work, DTOs, FluentValidation, global exception handling, role-based authorization on both sides (API attributes + Angular guards), transactions around stock movements, pagination/search/sorting, and unit tests.

> **Companion learning guide (Arabic PDF):** `docs/ERP-ASP.NET-Core-Learning-Guide.pdf` explains every layer of this codebase step by step, with interview questions and answers.

---

## Modules

| Module | Endpoints | Highlights |
|---|---|---|
| **Auth** | `POST /api/auth/login`, `POST /api/auth/register` (Admin) | ASP.NET Identity password hashing + JWT (roles in claims) |
| **Dashboard** | `GET /api/dashboard/stats` | Counts, low-stock alerts, today/month revenue, recent invoices |
| **Catalog** | `/api/categories`, `/api/products` | CRUD, unique SKU, category/supplier lookup, manual stock adjustment |
| **CRM** | `/api/customers`, `/api/suppliers` | CRUD, soft delete, search + paging |
| **Sales** | `/api/salesinvoices` | Create invoice in a **transaction**: validate stock → totals + 14% VAT → deduct stock; cancel restores stock |
| **Purchases** | `/api/purchases` | Purchase orders; receiving adds stock |
| **HR** | `/api/departments`, `/api/employees` | Departments + employees CRUD |

Every response uses one envelope: `{ success, message, data, errors }` (`ApiResponse<T>`).

## Architecture

```
ERP.API            Controllers, Program.cs, ExceptionMiddleware, Swagger, CORS
   │  references
ERP.Application    DTOs, Services (business rules), Validators, Interfaces, manual Mappers
   │  references
ERP.Domain         Entities, Enums — zero dependencies
ERP.Infrastructure EF Core (AppDbContext + Configurations), GenericRepository/UnitOfWork,
                   Identity AppUser, AuthService, JwtTokenService, DbSeeder
tests/ERP.Tests    xUnit tests over in-memory SQLite (real EF, no mocks for the sales flow)
```

Dependency rule: inner layers never reference outer ones. Transactions are abstracted behind `IAppTransaction` so `ERP.Application` does not depend on EF Core types.

## Tech stack

- .NET 8 / ASP.NET Core Web API, EF Core 8 (SQLite by default, SQL Server supported)
- ASP.NET Identity + JWT Bearer authentication, role-based authorization (`Admin`, `Sales`, `Accountant`, `HR`)
- FluentValidation (request validation), Swashbuckle/Swagger with Bearer support
- Repository + Unit-of-Work, soft delete, audit fields (`CreatedAt`/`UpdatedAt`), global exception middleware
- xUnit tests, Docker + docker-compose (SQL Server + Angular/nginx)
- **Angular 20** frontend: standalone components, signals-based auth state, functional HTTP interceptors (JWT + 401 handling), `authGuard`/`roleGuard`, reactive forms (incl. FormArray invoice builder), Bootstrap 5 UI, runtime EN/AR language switcher with full RTL support, and multi-currency display (EGP/USD/EUR/SAR/AED) with locale-aware numbers and dates
- **UI/UX:** responsive app shell (navy sidebar that collapses to an off-canvas drawer with backdrop on small screens), inline SVG icon component (no icon library), light professional theme with CSS variables, split login card with feature highlights + language/currency switchers, dashboard stat cards with icons, and spinner/empty states

## Run it (2 minutes, no database install needed)

Prereq: [.NET 8 SDK](https://dotnet.microsoft.com/download).

```powershell
cd ERP
dotnet run --project src\ERP.API\ERP.API.csproj
```

Then open `http://localhost:<port>/swagger`, click **Authorize**, and log in with the seeded demo admin:

| Username / Email | Password | Role |
|---|---|---|
| `admin@erp.local` | `Admin@123` | Admin |

The app creates a local SQLite file (`erp.db`), applies the schema and seeds demo data (categories, products, customers, employees, one paid invoice) on first run. Restarting never duplicates data.

Useful commands:

```powershell
dotnet build ERP.sln
dotnet test  ERP.sln
```

### Run the Angular frontend

Prereq: [Node.js 20+](https://nodejs.org). Keep the API running on port 5055 (the frontend points to `http://localhost:5055/api` in `frontend/src/environments/environment.ts`):

```powershell
# terminal 1: API on 5055
dotnet run --project src\ERP.API\ERP.API.csproj --urls http://localhost:5055

# terminal 2: Angular on 4200
cd frontend
npm install
npx ng serve --port 4200
```

Open `http://localhost:4200` and log in with `admin@erp.local` / `Admin@123`. The sidebar, routes, and buttons adapt to the user's role (e.g. Employees only for Admin/HR, Purchases only for Admin/Accountant) — and the API enforces the same rules server-side.

### Switch to SQL Server

1. In `src/ERP.API/appsettings.json` set `"Database": { "Provider": "SqlServer" }` and fix `ConnectionStrings:SqlServerConnection`.
2. Generate migrations once (the app falls back to `EnsureCreated` in development if none exist):

```powershell
dotnet tool install --global dotnet-ef --version 8.0.10
dotnet ef migrations add Initial -p src\ERP.Infrastructure -s src\ERP.API
dotnet run --project src\ERP.API\ERP.API.csproj
```

### Docker

```powershell
cd ERP
docker compose up --build   # SQL Server + API (5055) + Angular/nginx (4200)
```

## Example flow (try it in Swagger/Postman)

1. `POST /api/auth/login` → copy `data.accessToken`.
2. `GET /api/products?pageNumber=1&pageSize=5&sortBy=price&sortDirection=asc`
3. `GET /api/customers` → take a customer `id`.
4. `POST /api/salesinvoices` →
   ```json
   { "customerId": "<customer-id>", "status": 2,
     "items": [{ "productId": "<product-id>", "quantity": 1, "unitPrice": 0 }] }
   ```
   Stock decreases by 1; total = subtotal + 14% VAT. Ordering more than stock returns `400` with a clear message and **nothing is persisted**.
5. `GET /api/dashboard/stats` → revenue increases.

A ready-made collection is in [`postman/ERP.postman_collection.json`](postman/ERP.postman_collection.json).

## Deploy on Render (free, one click)

The repo ships a [Render Blueprint](render.yaml): a single Docker web service (API + Angular UI served from `wwwroot`) backed by a free Render PostgreSQL database (`Database:Provider = PostgreSql`).

1. Create a free account on [render.com](https://render.com) (sign up with GitHub).
2. Dashboard → **New +** → **Blueprint** → select this repository → **Apply**.
3. When prompted, set `Jwt__SecretKey` to a long random value (32+ characters) and keep it stable.
4. Wait for the first deploy (the image builds Angular + .NET, a few minutes), then open the service URL — the ERP UI is served from `/` and Swagger from `/swagger`. Log in with `admin@erp.local` / `Admin@123` (seeded automatically on the fresh database).

Free-plan notes: the web service sleeps after ~15 minutes idle (first visit after wake-up takes up to a minute), and free PostgreSQL databases expire after 30 days on Render — recreate the database (data re-seeds automatically) or upgrade the plan for persistent use.

## Design decisions worth mentioning in an interview

- **Transactions around stock:** invoice creation and purchase receiving run inside `IAppTransaction`; any failure rolls back stock + invoice together.
- **Soft delete + query filters:** rows are flagged `IsDeleted`; EF query filters hide them, so invoice history stays consistent.
- **No AutoMapper:** explicit `ToDto()/ToEntity()/UpdateFrom()` extension mappers — compile-time checked, no reflection, no vulnerable dependency.
- **Typed exceptions → HTTP codes:** `BusinessException`=400, `NotFoundException`=404, `UnauthorizedAppException`=401, FluentValidation=400 with error list — all translated by one middleware.
- **Defensive paging:** `PaginationRequest` clamps page size to 100; services support search + whitelisted sorts (`price`, `stock`, `name`, date).
- **Provider switch by config:** SQLite for demos/tests, SQL Server for real deployments — same DbContext code.
- **Runtime i18n (EN/AR) + multi-currency:** the Angular `LanguageService`/`TranslatePipe` dictionaries switch the entire UI instantly (menus, forms, validations, confirm dialogs, error/success toasts, role names, page titles), flip `dir` and enable Bootstrap's RTL stylesheet; numbers and dates are formatted with the active locale via `Intl`. Amounts stay stored in EGP in the database while `CurrencyService` converts only for display (fixed demo rates, clearly documented in code); input fields that feed the API (unit price, cost, discount) are explicitly labelled in EGP so users always know what they are typing.

## Project structure

```
ERP/
├─ ERP.sln
├─ src/
│  ├─ ERP.API/            Controllers · Middleware · Program.cs · appsettings.json
│  ├─ ERP.Application/    DTOs · Services · Validators · Mappings · Common · Interfaces
│  ├─ ERP.Domain/         Entities · Enums · Common/BaseEntity
│  └─ ERP.Infrastructure/ Persistence (DbContext, Configurations, Repositories, Seeder)
│                          Identity · Services (Auth/JWT) · DependencyInjection
├─ frontend/              Angular 20 app (src/app/core: auth, guards, interceptors, ErpService · features: dashboard, products, invoices...)
├─ tests/ERP.Tests/       Sales-invoice transaction tests (in-memory SQLite)
├─ postman/               Postman collection
├─ Dockerfile · docker-compose.yml
└─ README.md
```

## Testing

```powershell
dotnet test
```

3 tests cover the sales flow against a real EF Core context: total+VAT calculation with stock deduction, rollback when stock is insufficient, and negative-stock prevention on manual adjustment.

---

## للنسخ في الـ CV (اختر الصياغة المناسبة)

**ERP Management System — ASP.NET Core 8 + Angular (Full-Stack)**
*ASP.NET Core 8 · EF Core · SQL Server/SQLite · ASP.NET Identity · JWT · Angular 20 · TypeScript · Bootstrap · xUnit · Docker*

- Built a modular ERP REST API following layered architecture (Domain/Application/Infrastructure/API) serving auth, catalog, CRM, sales & purchases with stock control, HR, and dashboard analytics.
- Implemented JWT authentication with role-based authorization (Admin/Sales/Accountant/HR) using ASP.NET Identity; secured endpoints per role.
- Designed invoice/purchase workflows with database transactions ensuring atomic stock deduction/restoration; handled VAT (14%), discounts, and insufficient-stock cases.
- Applied Repository + Unit-of-Work patterns, DTOs with explicit mapping, FluentValidation, global exception middleware, soft delete, audit fields, and server-side pagination/search/sorting.
- Wrote xUnit integration tests over in-memory SQLite for core business rules; containerized API + SQL Server with Docker Compose; documented endpoints with Swagger/OpenAPI.
- Built the Angular 20 frontend: login flow with JWT interceptors, route/role guards, signal-based session state, and CRUD screens for all modules — including a reactive-forms invoice builder (FormArray) with live VAT/total calculation that mirrors the API logic.
- Delivered a fully bilingual (English/Arabic with RTL) responsive UI with instant language switching, locale-aware numbers/dates, and multi-currency display, plus an inline-SVG icon set and mobile off-canvas navigation.

## تشغيل سريع بالعربي

1. ثبّت .NET 8 SDK و Node.js 20+.
2. من مجلد `ERP` شغّل الـ API: `dotnet run --project src\ERP.API\ERP.API.csproj --urls http://localhost:5055`
3. في Terminal تاني شغّل الواجهة: من مجلد `frontend` نفّذ `npm install` ثم `npx ng serve --port 4200`
4. افتح `http://localhost:4200` (الواجهة) أو Swagger على `http://localhost:5055/swagger` وسجّل دخول: `admin@erp.local` / `Admin@123`
5. اقرأ ملف PDF المرافق: `docs/ERP-ASP.NET-Core-Learning-Guide.pdf` — بيشرح كل طبقة (ASP.NET و Angular) وأسئلة الانترفيو المتوقعة.
