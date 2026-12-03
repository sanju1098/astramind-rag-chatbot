import { ArrowUpRight, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Privacy Policy | AstraMind",
  description:
    "Learn how AstraMind collects, processes, stores and protects your information.",
};

const lastUpdated = "3 December 2026";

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
          AstraMind is a personal document question-answering application that
          enables users to upload PDF documents, retrieve relevant information
          and interact with AI-generated responses.
        </p>

        <p>
          This Privacy Policy explains how information is collected, processed,
          stored and shared when you use AstraMind.
        </p>
      </>
    ),
  },
  {
    id: "information-we-collect",
    title: "Information we collect",
    body: (
      <>
        <p>
          Depending on how you use AstraMind, the application may collect and
          process the following information:
        </p>

        <h3>Account information</h3>

        <ul>
          <li>Name and email address.</li>
          <li>Securely hashed passwords.</li>
          <li>Account identifiers and authentication records.</li>
          <li>Session information and expiration timestamps.</li>
          <li>IP addresses and user-agent information, where recorded.</li>
        </ul>

        <h3>Document information</h3>

        <ul>
          <li>Uploaded PDF documents and file metadata.</li>
          <li>File names, sizes and content types.</li>
          <li>Temporarily stored binary upload parts.</li>
          <li>Extracted document text and text passages.</li>
          <li>Generated vector embeddings.</li>
          <li>Document processing status and progress.</li>
          <li>Processing timestamps, retry attempts and error information.</li>
        </ul>

        <h3>Application information</h3>

        <ul>
          <li>User questions and active conversation context.</li>
          <li>Request counts and rate-limit records.</li>
          <li>Background processing and job identifiers.</li>
          <li>
            Workflow execution identifiers, step status and retry information.
          </li>
          <li>Operational, execution and diagnostic information.</li>
        </ul>
      </>
    ),
  },
  {
    id: "how-information-is-used",
    title: "How information is used",
    body: (
      <>
        <p>
          Information is processed to provide, maintain and protect the
          functionality of AstraMind.
        </p>

        <ul>
          <li>Create and manage user accounts.</li>
          <li>Authenticate users and maintain secure sessions.</li>
          <li>Upload, store and process PDF documents.</li>
          <li>Extract document text and generate searchable passages.</li>
          <li>Generate document and query embeddings.</li>
          <li>Retrieve relevant information using semantic similarity.</li>
          <li>Generate context-aware AI responses through Groq.</li>
          <li>Stream responses and maintain active conversation context.</li>
          <li>Monitor document processing and recover interrupted jobs.</li>
          <li>Enforce storage quotas and request limits.</li>
          <li>Identify technical issues and prevent misuse.</li>
          <li>Remove expired or deleted document data.</li>
        </ul>
      </>
    ),
  },
  {
    id: "document-processing",
    title: "Document processing",
    body: (
      <>
        <p>
          Uploaded PDF documents are divided into smaller binary parts and
          temporarily stored in PostgreSQL. This allows larger documents to be
          uploaded without requiring a single large request.
        </p>

        <p>
          Uploaded documents are queued for asynchronous processing through
          Vercel Workflow. Processing steps reconstruct documents in temporary
          execution storage, extract their text and divide the extracted content
          into overlapping passages.
        </p>

        <p>
          Workflow execution may generate processing identifiers, execution
          records, step inputs and outputs, retry information and diagnostic
          logs required to coordinate background processing and recovery.
        </p>

        <p>
          These passages are sent to Google Gemini for embedding generation. The
          resulting vector embeddings and associated text are stored in
          PostgreSQL to support semantic retrieval.
        </p>

        <p>
          Temporary upload parts are eligible for removal after successful
          processing. Extracted text and vector embeddings remain associated
          with the document until it is removed and the applicable cleanup
          process is completed.
        </p>

        <p>
          Failed or interrupted processing jobs may retain temporary upload data
          and processing checkpoints to support recovery and retry operations.
        </p>
      </>
    ),
  },
  {
    id: "chat-and-ai-processing",
    title: "Chat and AI processing",
    body: (
      <>
        <p>
          When you submit a question, AstraMind uses Google Gemini to generate a
          vector embedding of your query.
        </p>

        <p>
          Relevant document passages are retrieved from your authorized document
          library using semantic similarity search.
        </p>

        <p>
          Your question, selected recent conversation messages and retrieved
          document passages are provided to Groq for language model inference
          and streamed response generation.
        </p>

        <p>
          The entire uploaded PDF is not normally submitted to Groq. Instead,
          the application provides selected document passages based on retrieval
          relevance and available context limits.
        </p>

        <p>
          AstraMind does not currently maintain a persistent conversation
          history in its application database. Conversation messages are
          maintained in the active chat interface and may be lost when the page
          is refreshed or a new conversation is started.
        </p>

        <p>
          External AI providers may process or retain submitted information
          according to their applicable terms, privacy policies and service
          configurations.
        </p>
      </>
    ),
  },
  {
    id: "third-party-services",
    title: "Third-party services",
    body: (
      <>
        <p>
          AstraMind relies on external services to provide AI processing,
          database storage, application hosting, background workflow execution
          and scheduled maintenance.
        </p>

        <h3>Google Gemini</h3>

        <p>
          Google Gemini is used to generate vector embeddings from extracted
          document passages and user search queries.
        </p>

        <p>
          Information submitted to Google Gemini is subject to Google's
          applicable API terms and data processing policies.
        </p>

        <p>
          <a
            href="https://ai.google.dev/gemini-api/terms"
            target="_blank"
            rel="noopener noreferrer"
          >
            Gemini API Terms
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </a>
        </p>

        <h3>Groq</h3>

        <p>
          Groq is used for language model inference and AI-generated response
          streaming.
        </p>

        <p>
          Groq receives user questions, selected conversation messages and
          relevant document passages required to generate responses.
        </p>

        <p>
          Information submitted to Groq is subject to its applicable terms,
          privacy policies and service configurations.
        </p>

        <p>
          <a
            href="https://groq.com/privacy-policy/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Groq Privacy Policy
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </a>
        </p>

        <h3>Neon PostgreSQL</h3>

        <p>
          Neon provides the PostgreSQL database infrastructure used to store
          account information, authentication records, document metadata,
          temporary upload parts, extracted text, vector embeddings and
          application processing records.
        </p>

        <p>
          <a
            href="https://neon.com/privacy-policy"
            target="_blank"
            rel="noopener noreferrer"
          >
            Neon Privacy Policy
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </a>
        </p>

        <h3>Vercel</h3>

        <p>
          Vercel provides web application hosting, API execution, background
          workflow orchestration and scheduled maintenance infrastructure.
        </p>

        <p>
          Vercel Workflow coordinates asynchronous document processing and
          recovery operations. Uploaded document data may be processed within
          temporary execution environments during document reconstruction, text
          extraction and embedding generation.
        </p>

        <p>
          Workflow execution and scheduled maintenance may generate execution
          identifiers, step inputs and outputs, processing timestamps,
          operational logs and diagnostic information.
        </p>

        <p>
          Information processed through Vercel infrastructure is subject to its
          applicable terms, privacy policies, service configurations and
          retention practices.
        </p>

        <p>
          <a
            href="https://vercel.com/legal/privacy-policy"
            target="_blank"
            rel="noopener noreferrer"
          >
            Vercel Privacy Policy
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </a>
        </p>
      </>
    ),
  },
  {
    id: "authentication-and-sessions",
    title: "Authentication and sessions",
    body: (
      <>
        <p>
          AstraMind uses Better Auth to manage account authentication and
          session-based access.
        </p>

        <p>
          Authentication records are maintained within the application database.
          Passwords are stored using password hashing rather than as plain text.
        </p>

        <p>
          Session information is used to identify authenticated users, maintain
          account access and restrict document operations to authorized
          accounts.
        </p>

        <p>
          Users are responsible for maintaining the confidentiality of their
          account credentials.
        </p>
      </>
    ),
  },
  {
    id: "document-access",
    title: "Document access and isolation",
    body: (
      <>
        <p>
          Uploaded documents are associated with the account that uploaded them.
        </p>

        <p>
          AstraMind applies authentication and ownership checks to document
          listing, upload operations, deletion, processing retries and semantic
          retrieval.
        </p>

        <p>
          Document retrieval is restricted to eligible documents associated with
          the authenticated user. Deleted or incomplete documents are excluded
          from normal chat retrieval.
        </p>

        <p>
          Authorized infrastructure operators may have technical access to
          stored information when required for application maintenance,
          troubleshooting or security operations.
        </p>
      </>
    ),
  },
  {
    id: "data-retention",
    title: "Data retention",
    body: (
      <>
        <p>
          Information is retained for as long as necessary to provide
          application functionality, maintain account access, support document
          retrieval and perform operational maintenance.
        </p>

        <p>
          AstraMind uses scheduled background maintenance to manage temporary
          and expired document data. In the hosted environment, maintenance
          operations are scheduled through Vercel Cron.
        </p>

        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[460px] text-left text-sm">
            <thead className="border-b bg-card">
              <tr>
                <th
                  scope="col"
                  className="px-4 py-3 font-medium text-foreground"
                >
                  Data category
                </th>

                <th
                  scope="col"
                  className="px-4 py-3 font-medium text-foreground"
                >
                  Cleanup eligibility
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border">
              <tr>
                <td className="px-4 py-3">Abandoned uploads</td>
                <td className="px-4 py-3">After 24 hours</td>
              </tr>

              <tr>
                <td className="px-4 py-3">Failed processing data</td>
                <td className="px-4 py-3">After 7 days</td>
              </tr>

              <tr>
                <td className="px-4 py-3">Soft-deleted documents</td>
                <td className="px-4 py-3">After 30 days</td>
              </tr>

              <tr>
                <td className="px-4 py-3">
                  Eligible local temporary worker files
                </td>
                <td className="px-4 py-3">
                  After 48 hours in local worker mode
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <p>
          These periods represent cleanup eligibility rather than guaranteed
          deletion deadlines. Actual removal depends on scheduled maintenance
          execution, processing state and infrastructure availability.
        </p>

        <p>
          Hosted workflow execution environments, execution records and
          diagnostic logs may be subject to separate infrastructure retention
          policies. The application cleanup periods listed above do not
          necessarily apply to these records.
        </p>

        <p>
          External providers may apply separate retention periods to information
          processed through their services.
        </p>
      </>
    ),
  },
  {
    id: "document-deletion",
    title: "Document deletion",
    body: (
      <>
        <p>
          Users can remove uploaded documents through the document management
          interface.
        </p>

        <p>
          Document removal initially marks the document as deleted and excludes
          it from normal document listing and chat retrieval.
        </p>

        <p>
          Associated upload parts, extracted text and vector embeddings are
          removed through the applicable deletion and maintenance processes.
        </p>

        <p>
          Certain metadata or operational records may remain where necessary for
          processing consistency, maintenance or security purposes.
        </p>

        <p>
          Removing a document from AstraMind does not necessarily remove
          information previously processed by external AI providers or
          infrastructure services, including workflow execution records and
          diagnostic logs. Such information is subject to the respective
          provider's retention and deletion policies.
        </p>
      </>
    ),
  },
  {
    id: "cookies",
    title: "Cookies and browser storage",
    body: (
      <>
        <p>
          AstraMind uses authentication-related cookies to maintain user
          sessions and support secure access to protected application features.
        </p>

        <p>
          Disabling essential authentication cookies may prevent users from
          signing in or accessing their document library.
        </p>

        <p>
          Conversation messages and temporary interface state may be maintained
          in browser memory while the application is being used.
        </p>

        <p>
          Hosting and infrastructure providers may collect operational
          information necessary to deliver their services.
        </p>
      </>
    ),
  },
  {
    id: "security",
    title: "Security",
    body: (
      <>
        <p>
          AstraMind implements technical measures intended to protect
          information and restrict unauthorized access.
        </p>

        <ul>
          <li>Session-based authentication.</li>
          <li>Password hashing.</li>
          <li>Document ownership validation.</li>
          <li>Authenticated document retrieval.</li>
          <li>Request origin and input validation.</li>
          <li>Request rate limiting and storage quotas.</li>
          <li>Background job ownership and lease management.</li>
          <li>
            Persistent processing checkpoints and controlled workflow recovery.
          </li>
          <li>Authorization checks for scheduled maintenance requests.</li>
          <li>Controlled document deletion and cleanup.</li>
        </ul>

        <p>
          No application or storage system can guarantee absolute security.
          Users should avoid uploading highly sensitive, confidential or
          regulated information unless they have evaluated the associated
          processing and storage risks.
        </p>
      </>
    ),
  },
  {
    id: "your-information",
    title: "Managing your information",
    body: (
      <>
        <p>
          Users can manage uploaded documents through their document library and
          remove documents they no longer wish to retain.
        </p>

        <p>
          Requests concerning account information, correction, access or
          deletion may be directed to the project maintainer.
        </p>

        <p>
          Certain requests may require identity verification before information
          can be disclosed or removed. Applicable legal rights are not limited
          by this policy.
        </p>
      </>
    ),
  },
  {
    id: "policy-changes",
    title: "Changes to this policy",
    body: (
      <>
        <p>
          This Privacy Policy may be updated as application functionality,
          infrastructure, AI providers or data processing practices change.
        </p>

        <p>
          The latest version will be available on this page with its
          corresponding update date.
        </p>
      </>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    body: (
      <>
        <p>
          For questions about this Privacy Policy or the application's data
          processing practices, contact the AstraMind project maintainer through
          the project's GitHub repository.
        </p>

        <p>
          <a
            href="https://github.com/sanju1098/astramind-rag-chatbot"
            target="_blank"
            rel="noopener noreferrer"
          >
            AstraMind on GitHub
            <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </a>
        </p>

        <p>
          GitHub issues are public. Do not include passwords, private documents,
          account details or other sensitive information in public issue
          reports. Request an appropriate private communication channel when
          necessary.
        </p>
      </>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <main>
      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-3xl">
            <div className="mb-6 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-muted-foreground">
              <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
              Legal
            </div>

            <h1 className="font-display text-5xl font-normal tracking-tight sm:text-6xl">
              Privacy Policy
              <span className="text-primary">.</span>
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Understand how AstraMind collects, processes, stores and protects
              your information when you interact with your documents.
            </p>

            <div className="mt-6 font-mono text-xs text-muted-foreground">
              Last updated: <time dateTime="2026-12-02">{lastUpdated}</time>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-16 lg:px-8 lg:py-14">
        <aside className="self-start lg:sticky lg:top-24">
          <nav
            aria-label="Privacy Policy sections"
            className="rounded-lg border border-border bg-card p-4"
          >
            <h2 className="mb-4 font-sans text-xs font-medium uppercase tracking-widest text-muted-foreground">
              On this page
            </h2>

            <ol className="space-y-1">
              {sections.map((section, index) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="flex items-start gap-3 rounded-md px-2 py-2 text-sm leading-snug text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
                  >
                    <span className="shrink-0 font-mono text-xs leading-5 text-primary">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <span>{section.title}</span>
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        </aside>

        <article className="min-w-0">
          <div className="divide-y divide-border">
            {sections.map((section, index) => (
              <section
                key={section.id}
                id={section.id}
                aria-labelledby={`${section.id}-heading`}
                className="scroll-mt-24 py-8 first:pt-0"
              >
                <div className="mb-5 flex items-baseline gap-3">
                  <span className="shrink-0 font-mono text-xs text-primary">
                    {String(index + 1).padStart(2, "0")}
                  </span>

                  <h2
                    id={`${section.id}-heading`}
                    className="font-display text-2xl font-normal tracking-tight sm:text-3xl"
                  >
                    {section.title}
                  </h2>
                </div>

                <div className="space-y-4 text-sm leading-relaxed text-muted-foreground sm:text-base [&_a]:inline-flex [&_a]:items-center [&_a]:gap-1 [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:text-primary-hover [&_h3]:pt-2 [&_h3]:font-sans [&_h3]:text-base [&_h3]:font-medium [&_h3]:tracking-normal [&_h3]:text-foreground [&_li]:pl-1 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
                  {section.body}
                </div>
              </section>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-card p-5 sm:p-6">
            <div className="space-y-1">
              <h2 className="font-sans text-sm font-medium tracking-normal">
                Terms of Use
              </h2>

              <p className="text-sm text-muted-foreground">
                Learn about the conditions of using AstraMind.
              </p>
            </div>

            <Link
              href="/terms"
              className="inline-flex items-center gap-2 text-sm font-medium text-primary transition-colors hover:text-primary-hover"
            >
              Read terms
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </article>
      </div>
    </main>
  );
}
