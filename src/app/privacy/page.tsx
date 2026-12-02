import { ArrowUpRight, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "Learn how AstraMind collects, processes, stores and manages account information and document data.",
};

const lastUpdated = "2 December 2026";

const retentionPeriods = [
  {
    category: "Abandoned uploads",
    period: "24 hours",
    description: "Incomplete upload data becomes eligible for cleanup.",
  },
  {
    category: "Failed processing data",
    period: "7 days",
    description:
      "Retained upload parts and document processing data become eligible for removal.",
  },
  {
    category: "Deleted documents",
    period: "30 days",
    description:
      "Soft-deleted records and associated document data become eligible for permanent removal.",
  },
  {
    category: "Temporary worker files",
    period: "48 hours",
    description:
      "Inactive temporary processing directories become eligible for cleanup.",
  },
];

const sections: {
  id: string;
  title: string;
  body: ReactNode;
}[] = [
  {
    id: "overview",
    title: "Overview",
    body: (
      <>
        <p>
          This Privacy Policy describes how AstraMind handles information
          associated with your account, uploaded documents and interactions with
          the application.
        </p>

        <p>
          AstraMind processes information to provide document preparation,
          account management, semantic retrieval and AI-assisted question
          answering.
        </p>
      </>
    ),
  },
  {
    id: "information-collected",
    title: "Information we collect",
    body: (
      <>
        <h3 className="font-sans text-base font-medium tracking-normal text-foreground">
          Account information
        </h3>

        <p>
          When you create an account, the application stores information
          necessary to manage your identity and authentication.
        </p>

        <ul className="list-disc space-y-2 pl-5">
          <li>Name and email address.</li>
          <li>Password hashes used for authentication.</li>
          <li>Account identifiers and creation timestamps.</li>
          <li>Session information and expiration timestamps.</li>
          <li>
            Session-related technical information, such as IP addresses and
            browser user agents, where recorded.
          </li>
        </ul>

        <h3 className="pt-3 font-sans text-base font-medium tracking-normal text-foreground">
          Document information
        </h3>

        <p>
          Uploading a document creates records associated with your account,
          which may include:
        </p>

        <ul className="list-disc space-y-2 pl-5">
          <li>File name, file type, file size and upload timestamps.</li>
          <li>Temporary binary parts of the uploaded PDF.</li>
          <li>Extracted text and document passages.</li>
          <li>Numerical embeddings generated from document passages.</li>
          <li>
            Processing status, progress, retry attempts and processing
            timestamps.
          </li>
          <li>Processing error information and internal job identifiers.</li>
        </ul>

        <h3 className="pt-3 font-sans text-base font-medium tracking-normal text-foreground">
          Usage and technical information
        </h3>

        <p>
          The application maintains operational records required for request
          rate limiting, storage allocation, background job execution and
          service maintenance.
        </p>

        <p>
          Application and infrastructure logs may also contain technical
          information necessary for diagnosing errors and maintaining
          availability.
        </p>
      </>
    ),
  },
  {
    id: "information-use",
    title: "How information is used",
    body: (
      <>
        <p>
          Information collected through AstraMind is used to support application
          functionality, including:
        </p>

        <ul className="list-disc space-y-2 pl-5">
          <li>Authenticating users and maintaining sessions.</li>
          <li>Associating documents with their respective accounts.</li>
          <li>
            Processing uploaded PDFs and preparing searchable document passages.
          </li>
          <li>
            Generating embeddings and retrieving relevant document content.
          </li>
          <li>Producing AI-assisted responses to questions.</li>
          <li>
            Monitoring processing progress and recovering interrupted jobs.
          </li>
          <li>Enforcing storage quotas and request limits.</li>
          <li>Removing expired or unnecessary processing data.</li>
        </ul>
      </>
    ),
  },
  {
    id: "document-processing",
    title: "Document processing and storage",
    body: (
      <>
        <p>
          Uploaded PDFs are transferred in smaller parts and temporarily stored
          in the application's PostgreSQL database.
        </p>

        <p>
          During processing, a background worker reconstructs the PDF in a
          temporary local directory, extracts its text and divides the extracted
          content into searchable passages.
        </p>

        <p>
          These passages are converted into vector embeddings using an external
          AI service. Extracted text, embeddings and document metadata are
          retained to support subsequent retrieval requests.
        </p>

        <p>
          After successful processing, temporary upload parts are removed.
          Temporary local files are also cleaned up during normal processing and
          maintenance operations.
        </p>

        <p>
          Interrupted or failed processing jobs may retain temporary upload data
          and processing checkpoints to support recovery and retries.
        </p>

        <p>
          AstraMind is not intended to provide permanent storage or backup of
          original PDF files.
        </p>
      </>
    ),
  },
  {
    id: "chat-information",
    title: "Questions and chat information",
    body: (
      <>
        <p>
          When you submit a question, the application processes the question to
          identify relevant passages from eligible documents associated with
          your account.
        </p>

        <p>
          Your question, relevant conversation context and retrieved document
          passages may be sent to Google Gemini to generate a response.
        </p>

        <p>
          The current application does not persist chat conversations in its
          database. Conversation messages may be held temporarily in the
          application interface and transmitted as part of subsequent chat
          requests.
        </p>

        <p>
          External AI services and infrastructure providers may handle request
          information according to their own applicable terms and retention
          policies.
        </p>
      </>
    ),
  },
  {
    id: "external-services",
    title: "External service providers",
    body: (
      <>
        <p>
          AstraMind relies on external services to provide AI functionality and
          database infrastructure.
        </p>

        <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
          <div className="space-y-3 p-5">
            <h3 className="font-sans text-base font-medium tracking-normal text-foreground">
              Google Gemini
            </h3>

            <p>
              Google processes document passages and questions for embedding
              generation. Retrieved content and conversation context may also be
              transmitted to Gemini for answer generation.
            </p>

            <p>
              Google's handling of submitted information depends on the
              applicable Gemini API terms, service configuration and account
              plan.
            </p>

            <a
              href="https://ai.google.dev/gemini-api/terms"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary transition-colors hover:text-primary-hover"
            >
              Gemini API Terms
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </a>
          </div>

          <div className="space-y-3 p-5">
            <h3 className="font-sans text-base font-medium tracking-normal text-foreground">
              Neon PostgreSQL
            </h3>

            <p>
              Neon provides the database infrastructure used to store account
              information, authentication records, document metadata, temporary
              upload parts, extracted passages, embeddings and processing state.
            </p>

            <a
              href="https://neon.com/privacy-policy"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary transition-colors hover:text-primary-hover"
            >
              Neon Privacy Policy
              <ArrowUpRight aria-hidden="true" className="size-3.5" />
            </a>
          </div>

          <div className="space-y-3 p-5">
            <h3 className="font-sans text-base font-medium tracking-normal text-foreground">
              Application infrastructure
            </h3>

            <p>
              The infrastructure running the web application and background
              processing services may process technical request information,
              operational logs and temporary processing data as necessary to
              provide application functionality.
            </p>
          </div>
        </div>

        <p>
          Better Auth is used within the application for authentication and
          session management. Authentication records are stored in the
          application's database.
        </p>
      </>
    ),
  },
  {
    id: "account-isolation",
    title: "Account isolation and document access",
    body: (
      <>
        <p>
          Document records are associated with individual user accounts. The
          application applies ownership checks to document management and
          retrieval operations.
        </p>

        <p>
          Documents are not intentionally shared with other application users.
          Retrieval requests are restricted to eligible, successfully processed
          documents associated with the authenticated account.
        </p>

        <p>
          Account isolation does not mean that document content is processed
          exclusively on your device. Information is handled by application
          infrastructure and external services as described in this policy.
        </p>
      </>
    ),
  },
  {
    id: "retention",
    title: "Data retention and automated cleanup",
    body: (
      <>
        <p>
          Account information and active document data are retained as needed to
          provide application functionality.
        </p>

        <p>
          The application includes maintenance processes that identify expired
          upload records, unnecessary processing data and inactive temporary
          files.
        </p>

        <div className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-card">
          {retentionPeriods.map((item) => (
            <div key={item.category} className="space-y-2 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-sans text-sm font-medium tracking-normal text-foreground sm:text-base">
                  {item.category}
                </h3>

                <span className="font-mono text-xs text-primary sm:text-sm">
                  {item.period}
                </span>
              </div>

              <p className="text-sm leading-relaxed text-muted-foreground">
                {item.description}
              </p>
            </div>
          ))}
        </div>

        <p>
          These periods represent the current configured cleanup eligibility
          thresholds. They do not guarantee removal at an exact time.
        </p>

        <p>
          Actual removal depends on subsequent maintenance execution and service
          availability.
        </p>

        <p>
          Expired authentication sessions, verification records and rate-limit
          records are also eligible for periodic cleanup.
        </p>
      </>
    ),
  },
  {
    id: "deletion",
    title: "Document deletion",
    body: (
      <>
        <p>
          You can remove documents associated with your account through the
          Upload page.
        </p>

        <p>
          Document removal initially marks the record as deleted and excludes it
          from subsequent retrieval operations.
        </p>

        <p>
          Associated records, extracted passages and embeddings are permanently
          removed through maintenance processes according to the configured
          retention period.
        </p>

        <p>
          Database backups and recovery mechanisms may retain copies of
          information beyond its removal from the active application database,
          subject to the database provider's configuration and retention
          policies.
        </p>

        <p>
          Removing a document from AstraMind does not necessarily remove
          information previously processed or retained by external AI services.
        </p>
      </>
    ),
  },
  {
    id: "cookies",
    title: "Cookies and authentication sessions",
    body: (
      <>
        <p>
          AstraMind uses authentication cookies to maintain signed-in sessions
          and identify authenticated requests.
        </p>

        <p>
          Better Auth manages session creation, validation and expiration using
          authentication records stored in the application database.
        </p>

        <p>
          Session cookies are required for protected functionality, including
          document uploads, document management and chat.
        </p>

        <p>
          Signing out ends the current authenticated session. You can also
          manage cookies through your browser settings, although disabling
          required cookies may prevent authenticated functionality from working.
        </p>

        <p>
          The current application does not include dedicated advertising
          trackers or analytics integrations.
        </p>
      </>
    ),
  },
  {
    id: "security",
    title: "Data security",
    body: (
      <>
        <p>
          AstraMind implements application-level measures intended to reduce
          unauthorized access and misuse.
        </p>

        <ul className="list-disc space-y-2 pl-5">
          <li>Password hashing and session-based authentication.</li>
          <li>
            Account ownership validation for protected document operations.
          </li>
          <li>Request validation and trusted-origin checks.</li>
          <li>Storage quotas and operation-specific request limits.</li>
          <li>
            Restricted retrieval of incomplete or deleted document records.
          </li>
        </ul>

        <p>
          No application or storage system can guarantee absolute security.
          These measures do not eliminate all risks associated with processing
          or storing information online.
        </p>

        <p>
          Avoid submitting highly sensitive information unless you have
          evaluated the associated risks and are authorized to use the relevant
          processing services.
        </p>
      </>
    ),
  },
  {
    id: "data-requests",
    title: "Managing your information",
    body: (
      <>
        <p>
          You can manage and remove uploaded documents through the application's
          document management interface.
        </p>

        <p>
          Requests concerning account information, account deletion or other
          personal data can be directed to the project maintainer, subject to
          applicable legal requirements.
        </p>

        <p>
          Some information may need to be retained where necessary for security,
          legal obligations or legitimate operational requirements.
        </p>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: (
      <p>
        This policy may be updated when application functionality, data
        processing practices or infrastructure changes. The revision date
        displayed at the top of this page identifies the latest published
        version.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Privacy questions",
    body: (
      <>
        <p>
          General questions about the application's privacy practices can be
          raised through the project's GitHub repository.
        </p>

        <a
          href="https://github.com/sanju1098/astramind-rag/issues"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-medium text-primary transition-colors hover:text-primary-hover"
        >
          Visit the project issue tracker
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </a>

        <p>
          The issue tracker is publicly accessible. For requests involving
          personal information, ask the maintainer for a private communication
          channel without including sensitive details in the public issue.
        </p>
      </>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <main className="flex flex-1 flex-col">
      <section className="border-b border-border">
        <div className="container mx-auto px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <div className="mb-6 flex items-center gap-2">
              <ShieldCheck
                aria-hidden="true"
                className="size-4 text-primary"
                strokeWidth={1.5}
              />

              <span className="text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">
                Legal
              </span>
            </div>

            <h1 className="font-display text-5xl font-normal leading-tight tracking-tight sm:text-6xl">
              Privacy Policy
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Understand how your information is collected, processed, stored
              and managed when using AstraMind.
            </p>

            <p className="mt-6 font-mono text-xs text-muted-foreground">
              Last updated: <time dateTime="2026-12-02">{lastUpdated}</time>
            </p>
          </div>
        </div>
      </section>

      <div className="container mx-auto px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="mx-auto grid max-w-6xl items-start gap-10 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-16">
          <aside className="lg:sticky lg:top-24">
            <nav
              aria-label="Privacy Policy contents"
              className="rounded-lg border border-border bg-card p-5 lg:max-h-[calc(100dvh-8rem)] lg:overflow-y-auto"
            >
              <p className="mb-4 text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">
                On this page
              </p>

              <ol className="space-y-1">
                {sections.map((section, index) => (
                  <li key={section.id}>
                    <a
                      href={`#${section.id}`}
                      className="flex items-start gap-3 rounded-md px-2 py-2 text-sm leading-relaxed text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                    >
                      <span className="shrink-0 font-mono text-xs leading-5">
                        {String(index + 1).padStart(2, "0")}
                      </span>

                      <span>{section.title}</span>
                    </a>
                  </li>
                ))}
              </ol>
            </nav>
          </aside>

          <div className="min-w-0 divide-y divide-border">
            {sections.map((section, index) => (
              <section
                key={section.id}
                id={section.id}
                aria-labelledby={`${section.id}-heading`}
                className="scroll-mt-24 py-8 first:pt-0"
              >
                <div className="mb-5 flex items-baseline gap-3">
                  <span
                    aria-hidden="true"
                    className="shrink-0 font-mono text-sm text-primary"
                  >
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <h2
                    id={`${section.id}-heading`}
                    className="font-display text-2xl font-normal tracking-tight sm:text-3xl"
                  >
                    {section.title}
                  </h2>
                </div>

                <div className="space-y-4 text-sm leading-relaxed text-muted-foreground sm:text-base sm:leading-7">
                  {section.body}
                </div>
              </section>
            ))}

            <div className="flex flex-wrap items-center justify-between gap-4 pt-8">
              <p className="text-sm text-muted-foreground">
                Related legal information
              </p>

              <Link
                href="/terms"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-primary transition-colors hover:text-primary-hover"
              >
                Terms of Use
                <ArrowUpRight aria-hidden="true" className="size-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
