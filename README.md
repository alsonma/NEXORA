# NEXORA ERP

**A Multi-Tenant Enterprise Resource Planning Platform**

NEXORA ERP is a modular, multi-tenant ERP platform designed to help businesses manage their operations through a centralized application. It combines a modern web frontend, a scalable backend API, and an AI-powered Retrieval-Augmented Generation (RAG) service.

Each company operates with its own PostgreSQL database, providing tenant-level data isolation.

---

## 🚀 Project Overview

NEXORA ERP is built with a modular architecture consisting of three main services:

- **Frontend:** User interface for accessing ERP modules.
- **Backend:** Core business logic, authentication, authorization, tenant management, and APIs.
- **RAG Service:** AI-powered document processing and retrieval capabilities.

## 🛠️ Technology Stack

### Frontend
- React
- TypeScript
- Vite
- CSS

### Backend
- Node.js
- Express.js
- TypeScript
- Prisma ORM
- PostgreSQL
- JWT Authentication

### RAG Service
- Python
- FastAPI
- Retrieval-Augmented Generation (RAG)
- Vector-based document retrieval

### Database
- PostgreSQL
- Prisma ORM
- Separate database for each tenant

---

## 🏗️ Project Structure

```text
NEXORA/
│
├── frontend/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── .gitignore
│
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   └── tenant/
│   │       ├── migrations/
│   │       └── schema.prisma
│   ├── src/
│   ├── package.json
│   └── .gitignore
│
├── rag-service/
│   ├── app/
│   ├── requirements.txt
│   └── .gitignore
│
└── README.md
```

---

## ✨ Core Architecture

### 1. Multi-Tenant Architecture

NEXORA uses a separate PostgreSQL database for each company.

Key characteristics:

- Independent database for every tenant.
- Tenant identification through authenticated requests.
- Dynamic tenant database connections.
- Tenant-specific Prisma clients.
- Centralized platform database for tenant management.
- Database-level tenant data isolation.

### 2. Backend API

The backend manages the core ERP functionality.

Responsibilities include:

- Authentication and authorization.
- Tenant management.
- Role-based access control.
- Module-level access control.
- Database connectivity.
- Business logic and API endpoints.

### 3. AI-Powered RAG Service

The RAG service provides document-related AI capabilities.

Its responsibilities include:

- Document ingestion.
- Document processing.
- Information retrieval.
- Context-based AI responses.

---

## 📦 ERP Modules

NEXORA follows a modular ERP architecture.

Modules currently represented in the project include:

- Human Resource Management (HRM)
- Employee Management
- Attendance Management
- Leave Management
- Payroll Management
- Recruitment Management
- Performance Management
- Finance Management
- RAG / AI Document Processing

---

## ⚙️ Installation and Setup

### Prerequisites

Install the following before running the project:

- Node.js
- npm
- Python 3
- PostgreSQL
- Git

### 1. Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd NEXORA
```

### 2. Frontend Setup

```bash
cd frontend
npm install
```

Configure the frontend environment variables using `.env.example` if provided.

Start the development server:

```bash
npm run dev
```

### 3. Backend Setup

```bash
cd backend
npm install
```

Configure the backend `.env` file with the required database connections, authentication secrets, and application settings.

Generate the Prisma clients using the project's configured Prisma commands.

Start the backend:

```bash
npm run dev
```

### 4. RAG Service Setup

```bash
cd rag-service
python -m venv venv
```

Activate the virtual environment.

**Windows:**

```powershell
venv\Scripts\activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Configure the required environment variables and start the FastAPI service using the project's configured application entry point.

---

## 🗄️ Database and Migrations

NEXORA uses separate Prisma schemas for platform-level and tenant-level database operations.

- Platform database: Stores centralized platform information.
- Tenant databases: Store individual company data.

Tenant migrations are maintained separately under:

```text
backend/prisma/tenant/migrations/
```

Apply tenant migrations to the configured tenant database using:

```bash
npx prisma migrate deploy --config prisma.tenant.config.ts
```

**Important:** In a multi-tenant deployment, migrations must be applied to every relevant tenant database. The command above targets the database configured through the tenant Prisma configuration.

---

## 🔐 Environment Configuration

Environment files are intentionally excluded from version control.

Create the required `.env` files for each service using the corresponding example configuration.

Never commit:

- Database credentials.
- JWT secrets.
- API keys.
- Private configuration values.
- Production environment files.

---

## 🔒 Security and Data Isolation

NEXORA follows a tenant-aware architecture with:

- JWT-based authentication.
- Role and permission-based authorization.
- Module-level access control.
- Separate PostgreSQL databases for tenants.
- Environment-based configuration.
- Tenant-specific database connections.

---

## 🛣️ Future Improvements

Planned areas for further development include:

- Automated tenant migration management.
- Additional ERP modules.
- Enhanced AI-powered document assistance.
- Improved reporting and analytics.
- Production deployment and monitoring.
- Performance and scalability improvements.

---

## 👨‍💻 Development

NEXORA is an actively developed ERP platform. Its modular architecture is intended to support future business functionality and integrations.

---

## 📄 License

This project is currently maintained as a private project. Licensing and distribution terms can be added when decided.

---

**NEXORA ERP — One Platform. Multiple Businesses. Unified Management.**