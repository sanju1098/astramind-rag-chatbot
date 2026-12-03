import {
  ArrowRight,
  ArrowUpRight,
  Cpu,
  Database,
  HardDrive,
  Info,
  Layers,
  LockKeyhole,
  RefreshCw,
  Server,
  ShieldCheck,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { SectionHeading } from "@/components/section-heading";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export const metadata: Metadata = {
  title: "About",
  description:
    "Explore the architecture, engineering decisions, document processing infrastructure, security controls and technical capabilities behind AstraMind.",
};

type ContentItem = {
  title: string;
  text: string;
  icon: LucideIcon;
};

const specifications = [
  {
    value: "20 MB",
    label: "Maximum PDF size",
  },
  {
    value: "1,536",
    label: "Embedding dimensions",
  },
  {
    value: "1 GB",
    label: "Storage quota per account",
  },
  {
    value: "20",
    label: "Documents per account",
  },
];

const architecture: ContentItem[] = [
  {
    icon: Server,
    title: "Application layer",
    text: "Next.js handles page rendering, authenticated API requests, session validation and communication between the interface and backend services.",
  },
  {
    icon: HardDrive,
    title: "Chunked file transfer",
    text: "PDFs are transferred in 2 MiB parts through dedicated upload endpoints. File metadata and temporary binary parts are persisted in PostgreSQL.",
  },
  {
    icon: Cpu,
    title: "Asynchronous document processing",
    text: "Vercel Workflow coordinates document ingestion through durable execution steps. Uploaded PDFs are reconstructed in temporary storage, and their text is extracted inside an isolated Node.js worker thread.",
  },
  {
    icon: Layers,
    title: "Embedding generation",
    text: "Extracted document passages are divided into overlapping chunks and converted into 1,536-dimensional vector embeddings using Google Gemini. The same embedding model is used for search queries to maintain semantic compatibility.",
  },
  {
    icon: Database,
    title: "Vector persistence",
    text: "Document chunks and their embeddings are stored in Neon PostgreSQL. The pgvector extension supports cosine similarity queries and HNSW indexing.",
  },
  {
    icon: Workflow,
    title: "Retrieval-augmented generation",
    text: "User questions are converted into vector embeddings using Google Gemini. Relevant document passages are retrieved through cosine similarity, assembled with recent conversation context and passed to Groq for streamed response generation.",
  },
];

const ingestionPipeline = [
  "Upload API",
  "Temporary upload parts",
  "PostgreSQL job queue",
  "Vercel Workflow",
  "PDF extraction",
  "Text chunking",
  "Gemini embeddings",
  "Vector persistence",
  "Document ready",
];

const retrievalPipeline = [
  "Authenticated request",
  "Gemini query embedding",
  "Cosine similarity",
  "Context assembly",
  "Groq inference",
  "Response stream",
];

const reliability: ContentItem[] = [
  {
    icon: Workflow,
    title: "Durable workflow execution",
    text: "Document ingestion is divided into durable workflow steps, separating long-running processing from the lifecycle of an upload request.",
  },
  {
    icon: Server,
    title: "Atomic job ownership",
    text: "PostgreSQL row-level locking, SKIP LOCKED and time-limited leases coordinate job acquisition and reduce the risk of concurrent processing.",
  },
  {
    icon: RefreshCw,
    title: "Persistent checkpoints",
    text: "Prepared text chunks and completed embedding batches are persisted in PostgreSQL. Interrupted jobs can resume from saved progress when recovery is available.",
  },
  {
    icon: Cpu,
    title: "Controlled retries and recovery",
    text: "Recoverable failures use bounded retry attempts and exponential backoff. Expired leases and eligible queued jobs can be recovered through workflow execution and scheduled maintenance.",
  },
];

const security: ContentItem[] = [
  {
    icon: LockKeyhole,
    title: "Session-based authentication",
    text: "Better Auth manages account authentication and session lifecycle. Protected pages and API operations validate the current session.",
  },
  {
    icon: ShieldCheck,
    title: "Ownership enforcement",
    text: "Document operations and retrieval queries include account ownership checks. Incomplete and soft-deleted documents are excluded from search results.",
  },
  {
    icon: HardDrive,
    title: "Resource allocation",
    text: "Account-level storage quotas, document counts and active-job limits restrict resource consumption during upload initialization.",
  },
  {
    icon: Server,
    title: "Request validation",
    text: "API endpoints validate request payloads, enforce body-size limits, check trusted origins and apply operation-specific rate limits.",
  },
];

const maintenance = [
  {
    title: "Abandoned uploads",
    period: "24 hours",
    text: "Incomplete uploads become eligible for expiration and temporary upload data cleanup.",
  },
  {
    title: "Failed processing data",
    period: "7 days",
    text: "Retained data associated with failed processing jobs becomes eligible for removal.",
  },
  {
    title: "Soft-deleted documents",
    period: "30 days",
    text: "Deleted document records and their associated stored data become eligible for permanent removal.",
  },
  {
    title: "Local temporary worker files",
    period: "48 hours",
    text: "When local worker mode is used, stale processing directories become eligible for cleanup when they are no longer associated with an active job. Hosted workflows use temporary execution storage.",
  },
];

const stack = [
  {
    layer: "Application",
    tool: "Next.js + TypeScript",
    use: "Full-stack application architecture",
  },
  {
    layer: "Interface",
    tool: "Tailwind CSS + ShadCN UI",
    use: "Responsive and accessible user interface",
  },
  {
    layer: "AI integration",
    tool: "Vercel AI SDK",
    use: "Model integration and streamed responses",
  },
  {
    layer: "Language model inference",
    tool: "Groq",
    use: "Low-latency response generation using GPT-OSS",
  },
  {
    layer: "Embeddings",
    tool: "Google Gemini",
    use: "1,536-dimensional document and query embeddings",
  },
  {
    layer: "Database",
    tool: "Neon PostgreSQL",
    use: "Persistent application and document storage",
  },
  {
    layer: "Vector retrieval",
    tool: "pgvector",
    use: "Semantic similarity search and vector indexing",
  },
  {
    layer: "Database access",
    tool: "Drizzle ORM",
    use: "Type-safe database operations",
  },
  {
    layer: "Authentication",
    tool: "Better Auth",
    use: "Session management and account authentication",
  },
  {
    layer: "PDF extraction",
    tool: "pdf2json",
    use: "Text extraction from uploaded PDF documents",
  },
  {
    layer: "Text processing",
    tool: "LangChain Text Splitters",
    use: "Overlapping document chunk generation",
  },
  {
    layer: "Background orchestration",
    tool: "Vercel Workflow",
    use: "Durable asynchronous document processing",
  },
  {
    layer: "Job coordination",
    tool: "PostgreSQL",
    use: "Job acquisition, processing leases and persistent checkpoints",
  },
  {
    layer: "Scheduled maintenance",
    tool: "Vercel Cron",
    use: "Periodic data cleanup and eligible job recovery",
  },
  {
    layer: "Web infrastructure",
    tool: "Vercel",
    use: "Web application, API and serverless execution hosting",
  },
  {
    layer: "Local processing",
    tool: "Node.js + Docker",
    use: "Optional containerized PDF processing and maintenance workers",
  },
];

const limits = [
  {
    title: "Supported file formats",
    text: "The current ingestion pipeline supports PDF documents. Word documents, spreadsheets, presentations and other file formats are not supported.",
  },
  {
    title: "Text extraction",
    text: "PDFs must contain extractable text. Image-only documents and scanned pages require optical character recognition, which is not currently implemented.",
  },
  {
    title: "Processing duration",
    text: "Document processing depends on file size, extracted text volume, embedding provider limits and workflow availability. Documents may remain queued during infrastructure interruptions, retry delays or resource restrictions.",
  },
  {
    title: "Processing status",
    text: "Document status is refreshed periodically while processing is active. Displayed progress may temporarily differ from the actual background processing state.",
  },
  {
    title: "Retrieval scope",
    text: "Responses are generated using up to ten relevant document passages and a limited window of recent conversation messages. The entire document is not sent to the language model.",
  },
  {
    title: "Generated output",
    text: "Language models can misinterpret retrieved information or produce inaccurate statements. Important conclusions should be verified against the original document.",
  },
  {
    title: "Service restrictions",
    text: "Document processing and response generation are subject to application quotas, external provider rate limits, token limits and infrastructure availability.",
  },
  {
    title: "External AI processing",
    text: "Google Gemini processes document passages and search queries for embedding generation. Groq processes questions, recent conversation messages and retrieved passages for response generation.",
  },
];

function ContentGrid({ items }: { items: ContentItem[] }) {
  return (
    <div className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2">
      {items.map((item) => (
        <article key={item.title} className="bg-card p-6 sm:p-8">
          <item.icon
            aria-hidden="true"
            className="mb-5 size-6 text-muted-foreground"
            strokeWidth={1.5}
          />

          <h3 className="font-sans text-lg font-medium tracking-normal">
            {item.title}
          </h3>

          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            {item.text}
          </p>
        </article>
      ))}
    </div>
  );
}

function Pipeline({ title, stages }: { title: string; stages: string[] }) {
  return (
    <div>
      <p className="mb-5 text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">
        {title}
      </p>

      <ol className="flex flex-wrap items-center gap-x-3 gap-y-4 text-sm">
        {stages.map((stage, index) => (
          <li key={stage} className="flex items-center gap-3">
            <span className="rounded-md border border-border bg-card px-3 py-2">
              {stage}
            </span>

            {index < stages.length - 1 && (
              <ArrowRight
                aria-hidden="true"
                className="size-4 shrink-0 text-muted-foreground"
              />
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

export default function AboutPage() {
  return (
    <main className="flex flex-1 flex-col">
      <Section innerClassName="py-16 sm:py-20 lg:py-28">
        <div className="max-w-4xl space-y-7">
          <div className="flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-primary" />

            <span className="text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">
              Behind AstraMind
            </span>
          </div>

          <h1 className="font-display text-5xl font-normal leading-[1.08] tracking-tight sm:text-6xl lg:text-7xl">
            The engineering behind{" "}
            <span className="text-primary">AstraMind.</span>
          </h1>

          <p className="max-w-3xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            AstraMind explores the practical implementation of
            retrieval-augmented generation through asynchronous document
            ingestion, semantic information retrieval and low-latency language
            model inference.
          </p>

          <p className="max-w-3xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Its architecture brings together durable background workflows,
            persistent application state, controlled resource allocation and
            scheduled data lifecycle management.
          </p>
        </div>
      </Section>

      <section
        aria-label="Technical specifications"
        className="border-y border-border"
      >
        <div className="container mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <dl className="grid grid-cols-2 gap-px bg-border lg:grid-cols-4">
            {specifications.map((item) => (
              <div
                key={item.label}
                className="flex flex-col-reverse gap-2 bg-background px-4 py-8 text-center sm:px-6 sm:py-10"
              >
                <dt className="text-xs text-muted-foreground sm:text-sm">
                  {item.label}
                </dt>

                <dd className="font-display text-3xl font-normal tracking-tight tabular-nums sm:text-4xl">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <Section innerClassName="py-16 lg:py-24">
        <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">
              Engineering approach
            </p>

            <h2 className="mt-4 font-display text-4xl font-normal leading-tight tracking-tight sm:text-5xl">
              Designed around{" "}
              <span className="text-primary">separation of concerns.</span>
            </h2>
          </div>

          <div className="space-y-5 text-base leading-relaxed text-muted-foreground sm:text-lg">
            <p>
              Interactive requests and resource-intensive processing have
              different execution requirements. AstraMind separates these
              responsibilities so that long-running jobs do not depend on the
              lifecycle of a web request.
            </p>

            <p>
              PostgreSQL serves as the shared persistence layer, allowing the
              application and background workflows to coordinate through durable
              database records rather than in-memory state.
            </p>

            <p>
              Vercel Workflow separates background execution from interactive
              requests, while scheduled maintenance manages eligible expired
              records and interrupted jobs. Docker-based workers remain
              available as an optional local processing solution.
            </p>
          </div>
        </div>
      </Section>

      <Section
        className="border-y border-border bg-card/40"
        innerClassName="py-16 lg:py-24"
      >
        <SectionHeading
          eyebrow="System architecture"
          title="Inside the application."
          text="The system is organized into dedicated layers, each responsible for a specific part of the document and retrieval lifecycle."
        />

        <div className="grid gap-px overflow-hidden rounded-lg border border-border bg-border md:grid-cols-2 lg:grid-cols-3">
          {architecture.map((item, index) => (
            <article
              key={item.title}
              className="flex flex-col bg-card p-6 sm:p-8"
            >
              <div className="mb-7 flex items-center justify-between">
                <span className="font-mono text-sm text-primary">
                  {String(index + 1).padStart(2, "0")}
                </span>

                <item.icon
                  aria-hidden="true"
                  className="size-6 text-muted-foreground"
                  strokeWidth={1.5}
                />
              </div>

              <h3 className="font-sans text-lg font-medium tracking-normal">
                {item.title}
              </h3>

              <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                {item.text}
              </p>
            </article>
          ))}
        </div>

        <div className="mt-8 space-y-6 rounded-lg border border-border bg-background p-5 sm:p-6">
          <Pipeline
            title="Document ingestion pipeline"
            stages={ingestionPipeline}
          />

          <div className="border-t border-border" />

          <Pipeline
            title="Question answering pipeline"
            stages={retrievalPipeline}
          />
        </div>
      </Section>

      <Section innerClassName="py-16 lg:py-24">
        <SectionHeading
          eyebrow="Fault tolerance"
          title="Built to handle interruptions."
          text="Durable workflow steps, processing leases and persistent checkpoints support recovery from transient failures and interrupted execution."
        />

        <ContentGrid items={reliability} />
      </Section>

      <Section
        className="border-y border-border bg-card/40"
        innerClassName="py-16 lg:py-24"
      >
        <SectionHeading
          eyebrow="Application security"
          title="Controlled access at every layer."
          text="Authentication, ownership enforcement and resource restrictions form the foundation of the application's access-control model."
        />

        <ContentGrid items={security} />

        <div className="mt-6 flex flex-col items-start gap-4 rounded-lg border border-border bg-background p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <ShieldCheck
              aria-hidden="true"
              className="mt-0.5 size-5 shrink-0 text-muted-foreground"
              strokeWidth={1.5}
            />

            <p className="text-sm leading-relaxed text-muted-foreground">
              Additional information about data handling, external services and
              user responsibilities is available in the privacy policy.
            </p>
          </div>

          <Button asChild variant="link" className="h-auto shrink-0 px-0">
            <Link target="_blank" rel="noopener noreferrer" href="/privacy">
              Privacy policy
              <ArrowUpRight className="size-4" />
            </Link>
          </Button>
        </div>
      </Section>

      <Section innerClassName="py-16 lg:py-24">
        <SectionHeading
          eyebrow="Data lifecycle"
          title="Storage with a defined lifecycle."
          text="Scheduled maintenance identifies eligible expired records, recovers interrupted jobs and removes unnecessary processing data according to configured retention policies."
        />

        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="divide-y divide-border">
            {maintenance.map((item) => (
              <article
                key={item.title}
                className="grid gap-3 p-5 sm:p-6 md:grid-cols-[1fr_120px_2fr] md:gap-8"
              >
                <h3 className="font-sans text-base font-medium tracking-normal">
                  {item.title}
                </h3>

                <span className="font-mono text-sm text-primary">
                  {item.period}
                </span>

                <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {item.text}
                </p>
              </article>
            ))}
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          Retention periods represent cleanup eligibility thresholds. Actual
          removal occurs during subsequent maintenance runs and depends on
          service availability.
        </p>
      </Section>

      <Section
        className="border-y border-border bg-card/40"
        innerClassName="py-16 lg:py-24"
      >
        <SectionHeading
          eyebrow="Technology stack"
          title="Built with purpose."
          text="The technologies behind the application, from interface rendering to persistent background execution."
        />

        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader className="bg-muted/50">
              <TableRow className="hover:bg-transparent">
                <TableHead className="px-4 py-4 sm:px-6">Layer</TableHead>

                <TableHead className="px-4 py-4 sm:px-6">Technology</TableHead>

                <TableHead className="hidden px-6 py-4 md:table-cell">
                  Responsibility
                </TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {stack.map((item) => (
                <TableRow key={item.layer} className="hover:bg-accent/40">
                  <TableCell className="whitespace-normal px-4 py-4 align-top text-sm text-muted-foreground sm:px-6">
                    {item.layer}
                  </TableCell>

                  <TableCell className="whitespace-normal px-4 py-4 align-top sm:px-6">
                    <p className="font-medium text-foreground">{item.tool}</p>

                    <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground md:hidden">
                      {item.use}
                    </p>
                  </TableCell>

                  <TableCell className="hidden whitespace-normal px-6 py-4 align-top text-sm leading-relaxed text-muted-foreground md:table-cell">
                    {item.use}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </Section>

      <Section innerClassName="py-16 lg:py-24">
        <SectionHeading
          eyebrow="Transparency"
          title="Understanding the boundaries."
          text="The current implementation has defined capabilities and limitations that should be considered when working with the application."
        />

        <div className="divide-y divide-border border-y border-border">
          {limits.map((item) => (
            <article
              key={item.title}
              className="grid gap-3 py-6 md:grid-cols-[1fr_2fr] md:gap-10"
            >
              <h3 className="flex items-start gap-3 font-sans text-base font-medium tracking-normal">
                <Info
                  aria-hidden="true"
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  strokeWidth={1.5}
                />

                {item.title}
              </h3>

              <p className="pl-7 text-sm leading-relaxed text-muted-foreground sm:text-base md:pl-0">
                {item.text}
              </p>
            </article>
          ))}
        </div>
      </Section>
    </main>
  );
}
