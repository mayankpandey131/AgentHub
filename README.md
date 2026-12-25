<<<<<<< HEAD
# 🤖 AgentHub — AI Agent Management Platform

**Build, manage, execute, and schedule AI agents from one centralized workspace.**

AgentHub is a full-stack AI Agent Management Platform that enables users to create and manage intelligent AI agents, execute tasks using multiple AI providers, connect external services, and automate recurring tasks through scheduled execution.

The platform brings AI automation, integrations, execution monitoring, and analytics together in a single dashboard.

---

## ✨ Key Features

### 🤖 AI Agent Management
- Create, edit, and delete custom AI agents.
- Configure agent names, descriptions, and system prompts.
- Activate or deactivate agents.
- Manage multiple AI agents from a centralized dashboard.

### 🧠 Multi-Provider AI Execution
- Supports Groq and OpenRouter integrations.
- Select AI providers and models for individual agents.
- Execute custom tasks using configured system prompts.
- Store AI-generated responses and execution records.

### ⏰ Scheduled AI Execution
- Schedule recurring AI agent tasks.
- Supports daily and weekly execution.
- Configure execution time using the Asia/Kolkata timezone.
- Pause, resume, and delete schedules.
- Powered by Upstash QStash for reliable scheduled delivery and retries.

### 📧 Gmail Integration
- Connect Gmail accounts using Google OAuth.
- Access Gmail-related context for AI-assisted workflows.
- Generate email drafts with AI assistance.

### 💬 Slack Integration
- Connect Slack workspaces using OAuth.
- Fetch channels and read channel messages.
- Search Slack messages.
- Generate AI-powered channel summaries and message drafts.
- Send messages after user confirmation.

### 📊 Analytics & Execution Monitoring
- Monitor total agent executions.
- View execution history across agents.
- Filter and search execution records.
- Track successful and failed executions.
- View individual execution details and AI responses.

### 🔐 Authentication & Security
- Secure user authentication with Clerk.
- User-specific agent and schedule ownership.
- Encrypted OAuth tokens.
- API request rate limiting.
- QStash signature verification for scheduled execution endpoints.

---

## 🛠️ Tech Stack

| Category | Technologies |
|---|---|
| Frontend | Next.js, React, TypeScript |
| Styling | Tailwind CSS |
| Authentication | Clerk |
| Backend | Next.js API Routes |
| Database | Neon PostgreSQL |
| ORM | Prisma |
| AI Providers | Groq, OpenRouter |
| Integrations | Gmail API, Slack API |
| Scheduling | Upstash QStash |
| Rate Limiting | Upstash |
| Icons | Lucide React |
| Version Control | Git, GitHub |

---

## 🏗️ Application Architecture

```text
                   AgentHub
                      |
              Next.js Application
                      |
          +-----------+-----------+
          |           |           |
      Dashboard    API Routes   Clerk Auth
          |           |
          |      +----+-----+
          |      |          |
          |   AI Engine  Integrations
          |      |          |
          |   +--+--+    +---+----+
          |   |     |    |        |
          | Groq OpenRouter Gmail  Slack
          |
     PostgreSQL Database
          |
       Prisma ORM

          Upstash QStash
                |
        Scheduled Execution
                |
          AI Agent Runner
                |
        Execution History
```

---

## 🚀 Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/mayankpandey131/AgentHub.git
cd AgentHub
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Create a `.env` file in the project root.

Add the required configuration:

```env
DATABASE_URL=
DIRECT_URL=

NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=
CLERK_SECRET_KEY=

GROQ_API_KEY=
OPENROUTER_API_KEY=

QSTASH_TOKEN=
QSTASH_CURRENT_SIGNING_KEY=
QSTASH_NEXT_SIGNING_KEY=

APP_URL=

GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_REDIRECT_URI=

SLACK_CLIENT_ID=
SLACK_CLIENT_SECRET=
SLACK_REDIRECT_URI=
SLACK_USER_REDIRECT_URI=

GOOGLE_TOKEN_ENCRYPTION_KEY=

UPSTASH_REDIS_REST_URL=
UPSTASH_REDIS_REST_TOKEN=
```

Use the appropriate credentials from the respective service dashboards. Never commit your `.env` file or expose API keys.

### 4. Set up the database

Configure your Neon PostgreSQL database and Prisma environment.

Run:

```bash
npx prisma migrate dev
npx prisma generate
```

### 5. Start the development server

```bash
npm run dev


Open:

text
http://localhost:3000

## 📁 Project Structure

AgentHub/
├── prisma/
│   └── schema.prisma
│
├── src/
│   ├── agents/
│   │   └── tools/
│   │
│   ├── app/
│   │   ├── agents/
│   │   │   ├── page.tsx
│   │   │   ├── new/
│   │   │   │   └── page.tsx
│   │   │   └── [id]/
│   │   │       ├── page.tsx
│   │   │       ├── edit/
│   │   │       │   └── page.tsx
│   │   │       └── executions/
│   │   │           └── [executionId]/
│   │   │               └── page.tsx
│   │   │
│   │   ├── analytics/
│   │   │   └── page.tsx
│   │   ├── api/
│   │   │   ├── agents/
│   │   │   │   ├── route.ts
│   │   │   │   └── [id]/
│   │   │   │       ├── route.ts
│   │   │   │       └── execute/
│   │   │   │           └── route.ts
│   │   │   ├── integrations/
│   │   │   │   ├── google/
│   │   │   │   │   ├── connect/
│   │   │   │   │   ├── callback/
│   │   │   │   │   ├── disconnect/
│   │   │   │   │   ├── emails/
│   │   │   │   │   ├── send/
│   │   │   │   │   └── status/
│   │   │   │   └── slack/
│   │   │   │       ├── connect/
│   │   │   │       ├── callback/
│   │   │   │       ├── channels/
│   │   │   │       ├── messages/
│   │   │   │       ├── search/
│   │   │   │       ├── send/
│   │   │   │       └── user/
│   │   │   └── schedules/
│   │   │       ├── route.ts
│   │   │       ├── execute/
│   │   │       ├── test-trigger/
│   │   │       └── [id]/
│   │   ├── executions/
│   │   ├── gmail/
│   │   ├── schedules/
│   │   ├── settings/
│   │   ├── sign-in/
│   │   ├── sign-up/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   └── globals.css
│   │
│   ├── components/
│   │   ├── agents/
│   │   ├── chat/
│   │   ├── dashboard/
│   │   └── ui/
│   │
│   ├── lib/
│   │   ├── google-oauth.ts
│   │   ├── google-token-encryption.ts
│   │   ├── groq.ts
│   │   ├── prisma.ts
│   │   ├── qstash.ts
│   │   ├── ratelimit.ts
│   │   ├── slack.ts
│   │   └── validations.ts
│   │
│   ├── services/
│   ├── types/
│   └── proxy.ts
│
├── prisma7.config.ts
├── package.json
├── package-lock.json
└── README.md

## 🎯 Project Goals

AgentHub was developed to explore practical AI automation and full-stack application development.

The project focuses on:
- Building configurable AI agents.
- Integrating multiple AI providers.
- Connecting third-party services through OAuth and APIs.
- Automating recurring tasks using scheduled jobs.
- Managing asynchronous execution and failures.
- Building secure, scalable, and user-specific application workflows.

---

## 👨‍💻 Author

**Mayank Pandey**

- GitHub: [@mayankpandey131](https://github.com/mayankpandey131)
- Project: [AgentHub](https://github.com/mayankpandey131/AgentHub)

---

⭐ If you find this project interesting, consider giving it a star!
=======
# AgentHub
Full-stack AI Agent Management Platform with multi-provider AI execution, Gmail and Slack integrations, analytics, and scheduled AI agents.
>>>>>>> e4161a879b5b25ebd98e8de542fedcea92bba680
