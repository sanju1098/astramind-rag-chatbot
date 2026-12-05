# AstraMind

AstraMind is an AI-powered document question-answering application that transforms PDF documents into an interactive knowledge workspace. It enables users to upload documents, retrieve relevant information, uncover insights and interact with their content through natural language conversations.

Built using Retrieval-Augmented Generation (RAG), AstraMind combines semantic vector search, asynchronous document processing and low-latency language model inference to generate context-aware responses grounded in uploaded documents.

## Overview

AstraMind simplifies the process of exploring documents by allowing users to ask questions instead of manually searching through pages.

The application extracts text from uploaded PDFs, divides it into searchable passages, generates vector embeddings and stores them in a PostgreSQL database. When a user submits a question, relevant passages are retrieved through semantic similarity search and provided to a language model for response generation.

Google Gemini handles document and query embeddings, while Groq powers AI response generation and real-time streaming.

The hosted architecture is designed to use Vercel Workflow for durable asynchronous document processing, Neon PostgreSQL for job coordination and persistent checkpoints, and Vercel Cron for scheduled maintenance and eligible job recovery.

## Key Features

### Document Management

- Upload PDF documents up to 20 MB.
- Chunked file uploads using 2 MB parts.
- Personal document library with account-level isolation.
- Document processing status and progress tracking, with a target automatic refresh interval of 90 seconds during active processing.
- Retry failed document processing jobs.
- Document deletion and automated data cleanup.
- Account-level storage quotas and document limits.

### Intelligent Document Processing

- Durable asynchronous document processing using Vercel Workflow.
- Automated PDF text extraction.
- Recursive text splitting with overlapping chunks.
- Batch embedding generation using Google Gemini.
- Persistent vector storage using PostgreSQL and pgvector.
- Processing checkpoints for interrupted jobs.
- Automatic retry and job recovery mechanisms.

### AI-Powered Conversations

- Natural language question answering.
- Retrieval-Augmented Generation (RAG).
- Semantic document search using vector similarity.
- Low-latency response generation through Groq.
- Real-time response streaming.
- Context-aware follow-up conversations.
- Stop and regenerate responses.
- Copy generated responses.
- Markdown, tables and syntax-highlighted code rendering.
- Suggested questions for exploring documents.

### Authentication and Security

- Email and password authentication using Better Auth.
- Session-based access control.
- Secure password hashing.
- Protected application routes and API endpoints.
- Document ownership validation.
- User-specific semantic retrieval.
- Request validation and rate limiting.
- Storage and resource usage restrictions.
- Request origin validation.
- Secure forgot password and password reset functionality using Better Auth.
- Password reset email delivery through Gmail SMTP and Nodemailer.
- Single-use password reset links with a 15-minute expiration.
- Automatic session revocation after a successful password reset.
- Password reset request rate limiting and account enumeration protection.

### Background Processing and Reliability

- Durable background execution using Vercel Workflow.
- PostgreSQL-backed job queue and atomic job acquisition.
- Time-limited processing leases and ownership validation.
- Persistent text chunk and embedding checkpoints.
- Controlled retries with exponential backoff.
- Recovery of eligible interrupted processing jobs.
- Scheduled maintenance using Vercel Cron.
- Retention-based document data cleanup.
- Optional standalone Node.js and Docker-based workers for local processing.

### User Experience

- Minimal, Raycast-inspired dark interface.
- Responsive layouts across desktop, tablet and mobile.
- Accessible interface components.
- Interactive document management dashboard.
- Periodically refreshed processing indicators.
- Dedicated conversational workspace.
- Consistent typography and design system.
- Privacy Policy and Terms of Use.

## Technology Stack

### Frontend

| Technology   | Purpose                                   |
| ------------ | ----------------------------------------- |
| Next.js      | Full-stack React framework and App Router |
| React        | Component-based user interface            |
| TypeScript   | Type-safe application development         |
| Tailwind CSS | Utility-first styling                     |
| shadcn/ui    | Reusable and accessible UI components     |
| AI Elements  | Conversational interface components       |
| Streamdown   | Streaming Markdown and code rendering     |
| Lucide React | Application icons                         |

### Artificial Intelligence

| Technology               | Purpose                                        |
| ------------------------ | ---------------------------------------------- |
| Groq                     | Low-latency language model inference           |
| GPT-OSS 20B              | AI response generation                         |
| Google Gemini            | Document and query embedding generation        |
| Gemini Embedding 001     | 1,536-dimensional vector embeddings            |
| Vercel AI SDK            | AI provider integration and response streaming |
| LangChain Text Splitters | Recursive text splitting and chunk generation  |

### Backend and Database

| Technology             | Purpose                                       |
| ---------------------- | --------------------------------------------- |
| Node.js                | Server-side execution and background workers  |
| Next.js Route Handlers | Backend API endpoints                         |
| Next.js Server Actions | Server-side document management operations    |
| Neon PostgreSQL        | Persistent application and document storage   |
| pgvector               | Vector storage and semantic similarity search |
| Drizzle ORM            | Type-safe database operations and migrations  |
| Zod                    | Schema-based input and request validation     |
| Better Auth            | Authentication and session management         |
| pdf2json               | PDF text extraction                           |
| Nodemailer             | Server-side transactional email delivery.     |
| Gmail SMTP             | Password reset email service.                 |

### Infrastructure

| Technology           | Purpose                                         |
| -------------------- | ----------------------------------------------- |
| Vercel               | Application hosting and API execution           |
| Vercel Workflow      | Durable asynchronous document processing        |
| Vercel Cron          | Scheduled maintenance and eligible job recovery |
| PostgreSQL Job Queue | Persistent job coordination                     |
| Docker               | Optional containerized local processing         |
| Docker Compose       | Optional local background service orchestration |

### Typography

| Font          | Purpose                                     |
| ------------- | ------------------------------------------- |
| Fraunces      | Display headings                            |
| IBM Plex Sans | Application interface and conversation text |
| IBM Plex Mono | Code blocks and technical information       |

## Getting Started

Follow the instructions below to set up and run AstraMind locally.

### Prerequisites

Ensure the following tools and accounts are available:

- Node.js 22.x
- npm
- Git
- Neon PostgreSQL account
- Google Gemini API key
- Groq API key
- Vercel account (for hosted deployment)
- Docker and Docker Compose (optional for local worker mode)

### 1. Clone the Repository

```bash
git clone https://github.com/sanju1098/astramind-rag.git
cd astramind-rag
```

### 2. Install Dependencies

```bash
npm install
```

Alternatively, install dependencies using the existing lock file:

```bash
npm ci
```

### 3. Configure Environment Variables

Create a `.env` file in the project root using `.env.example`.

Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

macOS and Linux:

```bash
cp .env.example .env
```

```env
NEON_DATABASE_URL=your_neon_database_connection_string
GOOGLE_GENERATIVE_AI_API_KEY=your_google_gemini_api_key
GROQ_API_KEY=your_groq_api_key
BETTER_AUTH_SECRET=your_secure_authentication_secret
BETTER_AUTH_URL=http://localhost:3000
AUTH_REGISTRATION_ENABLED=true
LOG_LEVEL=info
PDF_PROCESSING_MODE=workflow
CRON_SECRET=your_secure_cron_secret
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=your_gmail_address@gmail.com
SMTP_PASS=your_google_app_password
SMTP_FROM="AstraMind <your_gmail_address@gmail.com>"
```

| Environment variable           | Description                            |
| ------------------------------ | -------------------------------------- |
| `NEON_DATABASE_URL`            | Neon PostgreSQL connection string      |
| `GOOGLE_GENERATIVE_AI_API_KEY` | Document and query embedding API key   |
| `GROQ_API_KEY`                 | AI response generation API key         |
| `BETTER_AUTH_SECRET`           | Authentication secret                  |
| `BETTER_AUTH_URL`              | Application authentication base URL    |
| `AUTH_REGISTRATION_ENABLED`    | Enables or disables registration       |
| `LOG_LEVEL`                    | Application logging level              |
| `PDF_PROCESSING_MODE`          | `workflow` or `worker` processing mode |
| `CRON_SECRET`                  | Authorizes maintenance requests        |

Generate a secure secret using:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Run this command separately for `BETTER_AUTH_SECRET` and `CRON_SECRET`. Never commit real credentials. If `.env.local` is present, ensure it does not override these settings unintentionally.

### 4. Obtain API Keys

Create accounts and obtain the required credentials from the following platforms:

| Service          | Website                            | Purpose                     |
| ---------------- | ---------------------------------- | --------------------------- |
| Neon PostgreSQL  | https://console.neon.tech          | Database and vector storage |
| Google AI Studio | https://aistudio.google.com/apikey | Embedding generation        |
| Groq Cloud       | https://console.groq.com/keys      | AI response generation      |

These services offer free-tier access subject to their respective availability, eligibility requirements and usage limits.

Never commit the `.env` file or expose API keys in client-side code.

### 5. Set Up the Database

Create a PostgreSQL project in Neon and copy its database connection string into `NEON_DATABASE_URL`.

Open the Neon SQL Editor and enable the pgvector extension:

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

Apply the existing database migrations:

```bash
npx drizzle-kit migrate
```

This creates the required database tables, indexes, relationships and other database objects defined by the project's migrations.

### 6. Drizzle ORM Commands

AstraMind uses Drizzle ORM for database schema management and migrations.

#### Generate Database Migrations

Generate migration files after modifying the database schema:

```bash
npx drizzle-kit generate
```

#### Apply Database Migrations

Apply pending migrations to the configured PostgreSQL database:

```bash
npx drizzle-kit migrate
```

#### Push Database Schema

Synchronize the database schema directly without generating migration files:

```bash
npx drizzle-kit push
```

Use this command only for development or disposable databases. For production environments, use generated and version-controlled migrations.

#### Open Drizzle Studio

Launch Drizzle Studio to inspect and manage database records:

```bash
npx drizzle-kit studio
```

#### Check Database Migrations

Check the consistency of generated migration files:

```bash
npx drizzle-kit check
```

#### Database Command Reference

| Command                    | Description                              |
| -------------------------- | ---------------------------------------- |
| `npx drizzle-kit generate` | Generate database migration files        |
| `npx drizzle-kit migrate`  | Apply pending database migrations        |
| `npx drizzle-kit push`     | Directly synchronize the database schema |
| `npx drizzle-kit studio`   | Open the database management interface   |
| `npx drizzle-kit check`    | Check migration consistency              |

For a fresh installation, applying the existing migrations is normally sufficient. Generating new migrations is only required when the database schema changes.

### 7. Run the Application

#### Option A: Workflow Mode

Set `PDF_PROCESSING_MODE=workflow` in `.env` and start the application:

```bash
npm run dev
```

Open http://localhost:3000.

The intended workflow mode dispatches processing after upload finalization without requiring a standalone PDF worker. Ensure the Workflow SDK is installed and `next.config.ts` exports `withWorkflow(nextConfig)`.

Local workflow execution must be verified: successful dispatch alone does not confirm processing has started. Scheduled Vercel Cron invocations do not run automatically in local development.

#### Option B: Local Worker Mode

Set `PDF_PROCESSING_MODE=worker` in `.env`.

```bash
npm run dev:all
```

| Service             | Responsibility                                     |
| ------------------- | -------------------------------------------------- |
| Next.js Application | UI, authentication, upload and chat APIs           |
| PDF Worker          | Extraction, chunking, embeddings and job recovery  |
| Maintenance Worker  | Temporary file cleanup and retention-based removal |

An active PDF worker is required in worker mode. Avoid running both processing modes against the same database concurrently.

### 8. Run Background Workers Using Docker (Optional)

Docker can be used as an alternative to workflow mode. Set `PDF_PROCESSING_MODE=worker` in `.env` before starting the containers. Docker is not required for an operational hosted workflow deployment.

Build and start the background services:

```bash
docker compose up -d --build
```

Check the running containers:

```bash
docker compose ps
```

View background worker logs:

```bash
docker compose logs -f
```

Restart the background services:

```bash
docker compose restart
```

Stop the background services:

```bash
docker compose down
```

When using Docker for background processing, start the Next.js application separately:

```bash
npm run dev
```

Ensure the application and Docker workers connect to the same Neon PostgreSQL database.

### 9. Using AstraMind

Once the application and selected processing environment are running:

1. Open AstraMind in your browser.
2. Register a new account.
3. Sign in using your credentials.
4. Navigate to the document upload workspace.
5. Select and upload a PDF document up to 20 MB.
6. Wait for background processing to complete.
7. Navigate to the chat workspace.
8. Ask questions about your uploaded documents.
9. Explore generated responses and continue with follow-up questions.

Documents become available for semantic retrieval after successful processing. The intended automatic status refresh interval is 90 seconds (1.5 minutes) during active processing; immediate refreshes after user actions are separate.

### 10. Code Quality and Validation

Run TypeScript validation:

```bash
npm run typecheck
```

Run linting checks:

```bash
npm run lint
```

Generate a production build:

```bash
npm run build
```

Start the production application locally:

```bash
npm run start
```

Standalone background workers must be started separately only when using worker mode.

## Production Deployment

### Vercel Configuration

| Configuration       | Value           |
| ------------------- | --------------- |
| Framework Preset    | Next.js         |
| Node.js Version     | 22.x            |
| Install Command     | `npm ci`        |
| Build Command       | `npm run build` |
| Development Command | `npm run dev`   |
| Output Directory    | Default         |
| Root Directory      | Project root    |

Configure the environment variables from the Getting Started section in Vercel project settings. Set the production values for:

```env
BETTER_AUTH_URL=https://your-app.vercel.app
PDF_PROCESSING_MODE=workflow
CRON_SECRET=your_secure_cron_secret
```

Use the intended production Neon connection string and provider credentials. Do not configure a local Workflow runtime override in production.

Enable pgvector in Neon and apply existing migrations to the intended production database:

```sql
CREATE EXTENSION IF NOT EXISTS vector;
```

```bash
npx drizzle-kit migrate
```

### Vercel Workflow

The intended hosted architecture dispatches a workflow after successful upload finalization. Workflow steps acquire the document job, reconstruct the PDF, extract text, prepare chunks, generate embeddings and finalize processing. PostgreSQL stores ownership, progress and checkpoints.

An operational hosted workflow does not require continuously running external Docker workers.

### Scheduled Maintenance

Configure `vercel.json` to schedule `/api/maintenance` through Vercel Cron. The endpoint requires `CRON_SECRET` and supports eligible queued job dispatch, expired lease recovery and retention-based database cleanup. The schedule must comply with the selected Vercel plan.

For manual local maintenance, use a second PowerShell terminal while the application is running:

```powershell
$headers = @{ Authorization = "Bearer YOUR_CRON_SECRET" }
Invoke-RestMethod -Uri "http://localhost:3000/api/maintenance" -Method Get -Headers $headers
```

Replace the placeholder with the configured secret. A successful maintenance response does not by itself confirm that dispatched workflows complete.

### Deployment Verification

1. Confirm authentication and upload functionality.
2. Upload a small text-based PDF and inspect the workflow run ID and execution logs.
3. Verify the document transitions from queued to processing and completed.
4. Test semantic retrieval and streamed responses.
5. Verify maintenance authorization and scheduled execution.
6. Confirm cleanup and recovery behavior using a test database.

Hosted workflow execution and scheduled maintenance remain subject to provider quotas and infrastructure availability.

## Troubleshooting

| Issue                                    | Possible cause or action                                                                                                        |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| Document remains queued in workflow mode | Verify dispatch logs, run ID, Workflow endpoint execution and job acquisition. A successful dispatch is not proof of execution. |
| Workflow endpoint compilation stalls     | Inspect Next.js and Workflow logs; test the bundler configuration if necessary.                                                 |
| Existing queued jobs                     | Invoke authorized maintenance and inspect retry eligibility.                                                                    |
| Progress appears unchanged               | Allow the next status refresh; inspect database state and workflow logs independently.                                          |
| Local worker mode remains queued         | Start `npm run dev:all` or Docker workers.                                                                                      |
| Upload rejected                          | Check PDF format and 20 MB limit.                                                                                               |
| Database connection fails                | Verify `NEON_DATABASE_URL`.                                                                                                     |
| Missing tables or vector extension       | Apply migrations and enable pgvector.                                                                                           |
| Embedding generation fails               | Check Gemini credentials and quotas.                                                                                            |
| Chat response fails                      | Check Groq credentials, model availability and quotas.                                                                          |
| Authentication fails                     | Check Better Auth configuration.                                                                                                |
| Registration unavailable                 | Check `AUTH_REGISTRATION_ENABLED`.                                                                                              |
| PDF extraction fails                     | Use a supported text-based PDF.                                                                                                 |
| Maintenance returns unauthorized         | Check `CRON_SECRET` and bearer authorization.                                                                                   |
| Deleted data remains                     | Check retention eligibility and maintenance execution.                                                                          |

## How AstraMind Works

```mermaid
flowchart TD
    A[User Uploads PDF] --> B[Next.js Upload API]
    B --> C[PostgreSQL Job Queue]
    C --> D[Vercel Workflow]
    D --> E[PDF Extraction and Text Chunking]
    E --> F[Google Gemini Embeddings]
    F --> G[Neon PostgreSQL and pgvector]

    H[User Question] --> I[Gemini Query Embedding]
    I --> J[Semantic Retrieval]
    G --> J
    J --> K[Context Assembly]
    K --> L[Groq Inference]
    L --> M[Streamed Response]

    N[Vercel Cron] --> O[Maintenance API]
    O --> C
```

### 1. Document Upload

Users upload PDF documents through the document management workspace.

Large documents are divided into smaller binary parts and temporarily stored in PostgreSQL. Once the upload is completed, the document is queued for background processing.

### 2. Document Processing

In workflow mode, Vercel Workflow coordinates job acquisition and processing. In local worker mode, the standalone PDF worker claims eligible jobs. Uploaded files are reconstructed in temporary storage and their text is extracted using pdf2json in an isolated Node.js worker thread.

Extracted content is divided into smaller overlapping passages using recursive text splitting.

### 3. Embedding Generation

Document passages are converted into 1,536-dimensional vector embeddings using Google Gemini.

The extracted passages and their corresponding embeddings are stored incrementally in Neon PostgreSQL using pgvector. Persistent checkpoints support eligible retries. Once all embeddings are saved, the document is marked completed and temporary upload parts are removed through the applicable cleanup operations.

### 4. Semantic Retrieval

When a user submits a question, Google Gemini generates a vector embedding of the query.

AstraMind performs cosine similarity search to identify relevant passages from the authenticated user's completed documents.

### 5. Response Generation

Retrieved passages are combined with the user's question and selected recent conversation messages.

The assembled context is provided to Groq, which generates a response using the configured language model.

### 6. Response Streaming

Generated responses are streamed to the chat interface using the Vercel AI SDK.

Users can continue asking follow-up questions, stop generation, regenerate responses or start a new conversation.

## Retrieval-Augmented Generation

AstraMind uses Retrieval-Augmented Generation to combine document retrieval with language model inference.

Instead of relying entirely on a language model's existing knowledge, the application retrieves relevant information from uploaded documents and includes it in the generation context.

This approach enables:

- Document-grounded question answering.
- Semantic understanding beyond exact keyword matching.
- Context-aware information retrieval.
- Reduced reliance on unsupported model knowledge.
- Efficient use of language model context.
- Personalized retrieval from authorized documents.

The application separates embedding generation from response generation, allowing each AI provider to handle its respective responsibility independently.

## Use Cases

### Research and Analysis

- Explore research papers and publications.
- Extract important findings and conclusions.
- Understand complex research concepts.
- Identify relationships across documents.
- Retrieve relevant supporting information.

### Learning and Education

- Interact with textbooks and study materials.
- Summarize educational documents.
- Understand difficult concepts through explanations.
- Generate revision questions.
- Explore lecture notes and reference materials.

### Professional Documentation

- Search technical documentation.
- Understand software specifications.
- Explore internal knowledge documents.
- Retrieve relevant implementation details.
- Summarize reports and project documentation.

### Business and Productivity

- Review business reports.
- Identify important information from lengthy documents.
- Explore policies and operational guidelines.
- Compare information across uploaded documents.
- Reduce time spent manually searching through PDFs.

### Personal Knowledge Management

- Maintain a searchable document library.
- Explore personal reference materials.
- Retrieve previously stored information.
- Organize knowledge through conversational interactions.
- Discover insights across multiple documents.

## Application Limits

| Resource                                   | Limit          |
| ------------------------------------------ | -------------- |
| Supported file format                      | PDF            |
| Maximum individual file size               | 20 MB          |
| Upload part size                           | 2 MB           |
| Storage per account                        | 1 GB           |
| Maximum documents per account              | 20             |
| Maximum active processing jobs per account | 3              |
| Vector embedding dimensions                | 1,536          |
| Text chunk size                            | 800 characters |
| Text chunk overlap                         | 200 characters |

Additional application-level request limits, workflow execution limits and external AI provider quotas apply. The intended status polling interval is 90 seconds; this does not control background execution speed.

## Data Management

AstraMind implements a defined document data lifecycle to manage temporary storage, failed processing jobs and deleted documents.

| Data Category                         | Cleanup Eligibility |
| ------------------------------------- | ------------------- |
| Abandoned uploads                     | After 24 hours      |
| Failed processing data                | After 7 days        |
| Soft-deleted documents                | After 30 days       |
| Eligible local temporary worker files | After 48 hours      |

Hosted maintenance is scheduled through Vercel Cron. The 48-hour temporary directory cleanup applies to local worker mode only.

These periods indicate cleanup eligibility, not guaranteed deletion deadlines. Actual removal depends on maintenance execution, processing state and infrastructure availability.

Hosted workflow records and logs may follow separate provider retention policies.

## Deployment Architecture

| Service         | Responsibility                                        |
| --------------- | ----------------------------------------------------- |
| Vercel          | Next.js application and API hosting                   |
| Vercel Workflow | Durable asynchronous processing                       |
| Vercel Cron     | Scheduled maintenance and eligible job recovery       |
| Neon PostgreSQL | Application storage, job coordination and checkpoints |
| pgvector        | Vector storage and semantic retrieval                 |
| Google Gemini   | Document and query embeddings                         |
| Groq            | Language model inference and response streaming       |
| Better Auth     | Authentication and sessions                           |

Standalone Node.js workers and Docker Compose remain optional alternatives for local processing. The hosted workflow architecture is intended to operate without external continuous workers once verified.

## Privacy and Security

AstraMind restricts document access and retrieval to the authenticated account associated with each document.

The application uses external AI providers for specific processing responsibilities:

- Google Gemini processes extracted document passages and search queries for embedding generation.
- Groq processes user questions, selected conversation messages and retrieved document passages for response generation.
- Neon PostgreSQL stores application records, document metadata, extracted passages and vector embeddings.
- Better Auth manages authentication and session-based access.
- Vercel provides hosting, workflow execution and scheduled maintenance infrastructure. Workflow records may include execution identifiers, step inputs and outputs, retry information and diagnostic logs. External infrastructure retention policies may differ from application cleanup periods.

Conversation history is maintained within the active chat interface and is not currently stored as persistent chat history in the application database.

Users should avoid uploading sensitive or confidential information unless they have evaluated the associated external processing risks.

For additional information, refer to the application's Privacy Policy and Terms of Use.

## Current Limitations

- Only PDF documents are currently supported.
- Scanned and image-only PDFs without extractable text are not supported.
- Optical character recognition (OCR) is not currently implemented.
- Document processing depends on workflow availability or an active standalone worker in local worker mode.
- Workflow execution and recovery are not guaranteed.
- Status updates are periodic rather than continuous.
- Scheduled maintenance depends on infrastructure availability and configured execution schedules.
- Processing duration depends on document size, extracted text volume and available resources.
- AI functionality is subject to external provider request and token limits.
- Responses are generated from selected relevant passages rather than the entire document.
- Conversation history is not persistently stored.
- AI-generated responses may contain inaccuracies and should be independently verified.

## Future Enhancements

- Hybrid semantic and keyword search.
- Conversational query rewriting.
- Advanced retrieval and relevance ranking.
- Context window and token-budget optimization.
- Clickable document citations and source references.
- Document-specific conversation filtering.
- Persistent conversation history.
- Improved workflow execution monitoring and failure diagnostics.
- Advanced document processing analytics.
- Optical character recognition support.
- Additional document format support.
- Improved retrieval accuracy and response evaluation.

## Author

**Sanjay Kumar S R**

- GitHub: [sanju1098](https://github.com/sanju1098)
- LinkedIn: [Sanjay Kumar S R](https://www.linkedin.com/in/sanjay-kumar-s-r/)

## Acknowledgements

AstraMind is built using modern open-source technologies and cloud-based services, including Next.js, React, Groq, Google Gemini, Neon PostgreSQL, pgvector, Drizzle ORM, Better Auth, Vercel AI SDK, shadcn/ui, Vercel Workflow, Vercel Cron and Docker.

---

AstraMind | Turn documents into understanding.
