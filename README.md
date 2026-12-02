# AstraMind

AstraMind is an AI-powered document question-answering application that transforms PDF documents into an interactive knowledge workspace. It enables users to upload documents, retrieve relevant information, uncover insights and interact with their content through natural language conversations.

Built using Retrieval-Augmented Generation (RAG), AstraMind combines semantic vector search, asynchronous document processing and low-latency language model inference to generate context-aware responses grounded in uploaded documents.

## Overview

AstraMind simplifies the process of exploring large documents by allowing users to ask questions instead of manually searching through pages.

The application extracts text from uploaded PDFs, divides it into searchable passages, generates vector embeddings and stores them in a PostgreSQL database. When a user submits a question, relevant passages are retrieved through semantic similarity search and provided to a language model for response generation.

Google Gemini handles document and query embeddings, while Groq powers AI response generation and real-time streaming.

## Key Features

### Document Management

- Upload PDF documents up to 500 MB.
- Chunked file uploads for large documents.
- Personal document library with account-level isolation.
- Real-time document processing status and progress.
- Retry failed document processing jobs.
- Document deletion and automated data cleanup.
- Account-level storage quotas and document limits.

### Intelligent Document Processing

- Asynchronous background document processing.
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

### Background Processing and Reliability

- PostgreSQL-backed job queue.
- Atomic background job acquisition.
- Worker leases and heartbeat monitoring.
- Automatic recovery of interrupted processing jobs.
- Configurable retry mechanisms.
- Incremental processing checkpoints.
- Automated temporary file cleanup.
- Retention-based document data cleanup.
- Independent PDF processing and maintenance workers.

### User Experience

- Minimal, Raycast-inspired dark interface.
- Responsive layouts across desktop, tablet and mobile.
- Accessible interface components.
- Interactive document management dashboard.
- Real-time processing indicators.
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

### Infrastructure

| Technology           | Purpose                                     |
| -------------------- | ------------------------------------------- |
| Vercel               | Web application and API hosting             |
| Docker               | Containerized background processing workers |
| Docker Compose       | Background service orchestration            |
| PostgreSQL Job Queue | Persistent asynchronous job management      |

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

- Node.js 22.x or later
- npm
- Git
- Neon PostgreSQL account
- Google Gemini API key
- Groq API key
- Docker and Docker Compose (optional)

### 1. Clone the Repository

```bash
git clone https://github.com/sanju1098/astramind-rag-chatbot.git
cd astramind-rag-chatbot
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

For Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

For macOS and Linux:

```bash
cp .env.example .env
```

Configure the following environment variables:

```env
NEON_DATABASE_URL=your_neon_database_connection_string

GOOGLE_GENERATIVE_AI_API_KEY=your_google_gemini_api_key

GROQ_API_KEY=your_groq_api_key
GROQ_CHAT_MODEL=openai/gpt-oss-20b

BETTER_AUTH_SECRET=your_secure_random_secret
BETTER_AUTH_URL=http://localhost:3000

AUTH_REGISTRATION_ENABLED=true
```

| Environment Variable         | Description                               |
| ---------------------------- | ----------------------------------------- |
| NEON_DATABASE_URL            | Neon PostgreSQL connection string         |
| GOOGLE_GENERATIVE_AI_API_KEY | API key for document and query embeddings |
| GROQ_API_KEY                 | API key for AI response generation        |
| GROQ_CHAT_MODEL              | Language model used for chat generation   |
| BETTER_AUTH_SECRET           | Secret used for authentication security   |
| BETTER_AUTH_URL              | Application base URL                      |
| AUTH_REGISTRATION_ENABLED    | Enables or disables user registration     |

Generate a secure authentication secret using:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Copy the generated value into `BETTER_AUTH_SECRET`.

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

Start the Next.js application along with the PDF processing and maintenance workers:

```bash
npm run dev:all
```

Open the application in your browser:

```text
http://localhost:3000
```

The development environment consists of three independent services:

| Service             | Responsibility                                                       |
| ------------------- | -------------------------------------------------------------------- |
| Next.js Application | User interface, authentication, upload API and chat API              |
| PDF Worker          | PDF extraction, text chunking, embedding generation and job recovery |
| Maintenance Worker  | Temporary file cleanup and retention-based document removal          |

Running only the following command starts the Next.js application:

```bash
npm run dev
```

An active PDF background worker is required to process uploaded documents.

If the PDF worker is not running, uploaded documents will remain in the queued state until a worker becomes available.

### 8. Run Background Workers Using Docker

Docker can be used to run the PDF processing and maintenance workers independently from the Next.js application.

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

Once the application and background workers are running:

1. Open AstraMind in your browser.
2. Register a new account.
3. Sign in using your credentials.
4. Navigate to the document upload workspace.
5. Select and upload a PDF document.
6. Wait for background processing to complete.
7. Navigate to the chat workspace.
8. Ask questions about your uploaded documents.
9. Explore generated responses and continue with follow-up questions.

Documents become available for semantic retrieval after successful processing.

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

Background workers must be started separately when running the production application.

## Production Deployment

### Vercel

The Next.js application can be deployed to Vercel using its built-in Next.js framework support.

| Configuration    | Value           |
| ---------------- | --------------- |
| Framework Preset | Next.js         |
| Install Command  | `npm ci`        |
| Build Command    | `npm run build` |
| Output Directory | Default         |
| Root Directory   | Project root    |

Custom build settings are not required when Vercel correctly detects the Next.js application.

Configure the required environment variables in the Vercel project settings.

Update `BETTER_AUTH_URL` to match the deployed application URL:

```env
BETTER_AUTH_URL=https://your-app.vercel.app
```

Apply database migrations to the production database before using the deployed application:

```bash
npx drizzle-kit migrate
```

Ensure the migration command targets the intended production database.

### Background Worker Deployment

Vercel hosts the Next.js application and request-based API endpoints. It does not automatically run AstraMind's continuous background worker processes.

The PDF processing and maintenance workers must operate independently in an environment that supports long-running Node.js processes or Docker containers.

Start the containerized workers using:

```bash
docker compose up -d --build
```

Both the deployed application and background workers must use the same Neon PostgreSQL database.

If background workers are running on a local machine, document processing and maintenance are available only while that machine and its worker containers remain active.

## Troubleshooting

| Issue                          | Possible Cause                                 | Solution                                  |
| ------------------------------ | ---------------------------------------------- | ----------------------------------------- |
| Documents remain queued        | PDF worker is not running                      | Start `npm run dev:all` or Docker workers |
| Database connection fails      | Invalid database connection string             | Verify `NEON_DATABASE_URL`                |
| Database tables are missing    | Migrations have not been applied               | Run `npx drizzle-kit migrate`             |
| Vector extension error         | pgvector is not enabled                        | Enable the vector extension in Neon       |
| Embedding generation fails     | Invalid Gemini API key or provider limits      | Verify the API key and usage limits       |
| Chat response fails            | Invalid Groq API key, model or provider limits | Verify Groq configuration                 |
| Authentication fails           | Invalid authentication configuration           | Verify Better Auth environment variables  |
| Registration is unavailable    | Registration is disabled                       | Set `AUTH_REGISTRATION_ENABLED=true`      |
| PDF text extraction fails      | Scanned, encrypted or unsupported PDF          | Upload a supported text-based PDF         |
| Deleted data is not cleaned up | Maintenance worker is unavailable              | Start the maintenance worker              |
| Vercel uploads remain queued   | No active background worker                    | Start an independent PDF worker           |

## How AstraMind Works

### 1. Document Upload

Users upload PDF documents through the document management workspace.

Large documents are divided into smaller binary parts and temporarily stored in PostgreSQL. Once the upload is completed, the document is queued for background processing.

### 2. Document Processing

The PDF background worker claims queued documents, reconstructs the uploaded files and extracts their text.

Extracted content is divided into smaller overlapping passages using recursive text splitting.

### 3. Embedding Generation

Document passages are converted into 1,536-dimensional vector embeddings using Google Gemini.

The extracted passages and their corresponding embeddings are stored in Neon PostgreSQL using the pgvector extension.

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
| Maximum individual file size               | 500 MB         |
| Upload part size                           | 2 MB           |
| Storage per account                        | 1 GB           |
| Maximum documents per account              | 20             |
| Maximum active processing jobs per account | 3              |
| Vector embedding dimensions                | 1,536          |
| Text chunk size                            | 800 characters |
| Text chunk overlap                         | 200 characters |

Additional application-level request limits and external AI provider quotas apply.

## Data Management

AstraMind implements a defined document data lifecycle to manage temporary storage, failed processing jobs and deleted documents.

| Data Category                   | Cleanup Eligibility |
| ------------------------------- | ------------------- |
| Abandoned uploads               | After 24 hours      |
| Failed processing data          | After 7 days        |
| Soft-deleted documents          | After 30 days       |
| Eligible temporary worker files | After 48 hours      |

Cleanup operations are performed by background maintenance processes. Actual removal depends on worker availability and processing state.

## Deployment

AstraMind separates web application hosting from background document processing.

The Next.js application and API endpoints are hosted on Vercel, while Neon PostgreSQL provides persistent database storage, vector retrieval and background job coordination.

PDF processing and maintenance workers operate as independent Node.js processes and can be containerized using Docker.

An active PDF worker is required to process queued documents. Deploying the web application to Vercel alone does not automatically start the background workers.

This separation allows the application interface, AI response generation and document processing services to operate independently.

## Privacy and Security

AstraMind restricts document access and retrieval to the authenticated account associated with each document.

The application uses external AI providers for specific processing responsibilities:

- Google Gemini processes extracted document passages and search queries for embedding generation.
- Groq processes user questions, selected conversation messages and retrieved document passages for response generation.
- Neon PostgreSQL stores application records, document metadata, extracted passages and vector embeddings.
- Better Auth manages authentication and session-based access.

Conversation history is maintained within the active chat interface and is not currently stored as persistent chat history in the application database.

Users should avoid uploading sensitive or confidential information unless they have evaluated the associated external processing risks.

For additional information, refer to the application's Privacy Policy and Terms of Use.

## Current Limitations

- Only PDF documents are currently supported.
- Scanned and image-only PDFs without extractable text are not supported.
- Optical character recognition (OCR) is not currently implemented.
- Document processing requires an active background worker.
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
- Improved background worker availability monitoring.
- Advanced document processing analytics.
- Optical character recognition support.
- Additional document format support.
- Improved retrieval accuracy and response evaluation.

## Author

**Sanjay Kumar S R**

- GitHub: [sanju1098](https://github.com/sanju1098)
- LinkedIn: [Sanjay Kumar S R](https://www.linkedin.com/in/sanjay-kumar-s-r/)

## Acknowledgements

AstraMind is built using modern open-source technologies and cloud-based services, including Next.js, React, Groq, Google Gemini, Neon PostgreSQL, pgvector, Drizzle ORM, Better Auth, Vercel AI SDK, shadcn/ui and Docker.

---

AstraMind — Turn documents into understanding.
