import { ArrowUpRight, Scale } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Terms of Use | AstraMind",
  description:
    "Review the terms, responsibilities and limitations associated with using AstraMind.",
};

const lastUpdated = "3 December 2026";

const sections: {
  id: string;
  title: string;
  body: ReactNode;
}[] = [
  {
    id: "acceptance",
    title: "Acceptance of terms",
    body: (
      <>
        <p>These Terms of Use govern your access to and use of AstraMind.</p>

        <p>
          By creating an account, uploading documents or otherwise using the
          application, you agree to these terms and acknowledge the data
          processing practices described in our{" "}
          <Link target="_blank" rel="noopener noreferrer" href="/privacy">
            Privacy Policy
          </Link>
          .
        </p>

        <p>
          If you do not agree with these terms, you should discontinue use of
          the application.
        </p>
      </>
    ),
  },
  {
    id: "about-the-service",
    title: "About the service",
    body: (
      <>
        <p>
          AstraMind is a personal document question-answering application
          designed to help users explore, understand and retrieve information
          from uploaded PDF documents.
        </p>

        <p>
          The application uses retrieval-augmented generation, durable
          background workflows, asynchronous document processing, semantic
          vector search and external AI services to provide its functionality.
        </p>

        <p>
          Google Gemini is used for document and query embeddings, while Groq is
          used for language model inference and streamed response generation.
        </p>

        <p>
          AstraMind is maintained as a personal software project. It is not
          intended to provide enterprise-grade availability, guaranteed
          processing capacity or professional advisory services.
        </p>
      </>
    ),
  },
  {
    id: "user-accounts",
    title: "User accounts",
    body: (
      <>
        <p>
          Certain application features require an authenticated user account.
        </p>

        <p>Users are responsible for:</p>

        <ul>
          <li>Providing accurate account information.</li>

          <li>Maintaining the confidentiality of account credentials.</li>

          <li>Preventing unauthorized access to their accounts.</li>

          <li>
            Using the application in accordance with these terms and applicable
            laws.
          </li>

          <li>
            Informing the project maintainer of suspected unauthorized account
            activity where appropriate.
          </li>
        </ul>

        <p>
          Access may be restricted or suspended when necessary to protect
          application security, prevent misuse or maintain service availability.
        </p>
      </>
    ),
  },
  {
    id: "user-content",
    title: "User content and ownership",
    body: (
      <>
        <p>
          Users retain ownership of the documents and other content they upload,
          subject to any existing third-party rights.
        </p>

        <p>
          By uploading documents, you confirm that you have the necessary
          rights, permissions and authority to submit and process the content.
        </p>

        <p>
          You grant AstraMind permission to process your content as reasonably
          necessary to provide its functionality.
        </p>

        <p>This processing may include:</p>

        <ul>
          <li>Temporarily storing uploaded PDF data.</li>

          <li>Reconstructing and extracting document text.</li>

          <li>Dividing extracted text into searchable passages.</li>

          <li>Generating vector embeddings through Google Gemini.</li>

          <li>Storing extracted passages and associated embeddings.</li>

          <li>
            Retrieving relevant information from your authorized document
            library.
          </li>

          <li>
            Sending relevant document passages, questions and conversation
            context to Groq for response generation.
          </li>

          <li>
            Executing asynchronous document processing through hosted workflow
            infrastructure.
          </li>

          <li>
            Performing processing recovery, scheduled maintenance and document
            deletion operations.
          </li>
        </ul>

        <p>
          This permission is limited to operating, maintaining and protecting
          the application and does not transfer ownership of your uploaded
          documents to AstraMind.
        </p>

        <p>
          Users should not upload confidential, sensitive or regulated
          information unless they have the appropriate authorization and have
          evaluated the associated external processing risks.
        </p>
      </>
    ),
  },
  {
    id: "document-and-usage-limits",
    title: "Document and usage limits",
    body: (
      <>
        <p>
          AstraMind applies resource limits to manage processing capacity,
          storage consumption and service availability.
        </p>

        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[460px] text-left text-sm">
            <thead className="border-b bg-card">
              <tr>
                <th
                  scope="col"
                  className="px-4 py-3 font-medium text-foreground"
                >
                  Resource
                </th>

                <th
                  scope="col"
                  className="px-4 py-3 font-medium text-foreground"
                >
                  Current limit
                </th>
              </tr>
            </thead>

            <tbody className="divide-y divide-border">
              <tr>
                <td className="px-4 py-3">Supported document format</td>
                <td className="px-4 py-3">PDF</td>
              </tr>

              <tr>
                <td className="px-4 py-3">Maximum individual file size</td>
                <td className="px-4 py-3">20 MB</td>
              </tr>

              <tr>
                <td className="px-4 py-3">Storage per account</td>
                <td className="px-4 py-3">1 GB</td>
              </tr>

              <tr>
                <td className="px-4 py-3">Documents per account</td>
                <td className="px-4 py-3">20 documents</td>
              </tr>
            </tbody>
          </table>
        </div>

        <p>
          Additional restrictions may apply to active processing jobs, upload
          requests, processing retries, chat requests and conversation size.
        </p>

        <p>
          AI-powered functionality and background document processing are
          subject to external provider limits, including request quotas, token
          limits, model availability, workflow execution limits and available
          processing capacity.
        </p>

        <p>
          These restrictions may change and may temporarily affect document
          processing or response generation.
        </p>
      </>
    ),
  },
  {
    id: "acceptable-use",
    title: "Acceptable use",
    body: (
      <>
        <p>
          Users must use AstraMind responsibly and in accordance with applicable
          laws.
        </p>

        <p>You must not use the application to:</p>

        <ul>
          <li>
            Upload content that you do not have permission to access, reproduce
            or process.
          </li>

          <li>
            Upload malicious files or content intended to disrupt application
            functionality.
          </li>

          <li>
            Attempt to access another user's account, documents or private
            information.
          </li>

          <li>
            Bypass authentication, ownership checks, storage quotas or request
            limits.
          </li>

          <li>
            Attempt to extract credentials, API keys, internal configuration or
            protected system information.
          </li>

          <li>
            Interfere with background processing, database operations or
            application infrastructure.
          </li>

          <li>
            Submit excessive automated requests intended to exhaust available
            resources.
          </li>

          <li>
            Use the application for unlawful activities or activities that
            violate the rights of others.
          </li>
        </ul>

        <p>
          Access may be restricted when reasonably necessary to investigate
          suspected misuse, protect users or maintain application security.
        </p>
      </>
    ),
  },
  {
    id: "ai-generated-responses",
    title: "AI-generated responses",
    body: (
      <>
        <p>
          AstraMind generates responses using external language models and
          information retrieved from uploaded documents.
        </p>

        <p>
          Google Gemini generates embeddings used to identify relevant document
          passages. Groq processes selected passages, user questions and
          conversation context to generate responses.
        </p>

        <p>
          AI-generated responses may contain inaccuracies, incomplete
          information, incorrect interpretations or unsupported conclusions.
        </p>

        <p>
          Retrieval-augmented generation does not guarantee that every response
          is correct, comprehensive or fully supported by the uploaded
          documents.
        </p>

        <p>
          The application retrieves selected relevant passages rather than
          analyzing the complete contents of every uploaded document for each
          question.
        </p>

        <p>
          Users are responsible for independently verifying important
          information against the original documents before relying on generated
          responses.
        </p>

        <p>
          AstraMind is not a substitute for professional legal, medical,
          financial or other qualified advice.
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
          AstraMind relies on third-party services for AI processing, database
          storage, application hosting, background workflow execution and
          scheduled maintenance.
        </p>

        <ul>
          <li>
            <strong>Google Gemini:</strong> Document and query embedding
            generation.
          </li>

          <li>
            <strong>Groq:</strong> Language model inference and streamed
            response generation.
          </li>

          <li>
            <strong>Neon PostgreSQL:</strong> Database storage and vector
            retrieval infrastructure.
          </li>

          <li>
            <strong>Vercel:</strong> Web application hosting, API execution,
            durable background workflows and scheduled maintenance.{" "}
          </li>
        </ul>

        <p>
          The availability and operation of these services are subject to their
          respective terms, privacy policies, usage restrictions and technical
          limitations.
        </p>

        <p>
          Changes to external services, model availability, provider quotas or
          infrastructure may affect AstraMind's functionality.
        </p>

        <p>
          For additional information about how information is processed by these
          services, please review our{" "}
          <Link target="_blank" rel="noopener noreferrer" href="/privacy">
            Privacy Policy
          </Link>
          .
        </p>
      </>
    ),
  },
  {
    id: "document-removal",
    title: "Document removal",
    body: (
      <>
        <p>
          Users can remove uploaded documents through the document management
          interface.
        </p>

        <p>
          Removed documents are initially marked as deleted and excluded from
          normal document listing and semantic retrieval.
        </p>

        <p>
          Associated document data is removed through applicable background
          maintenance and cleanup processes.
        </p>

        <p>
          Permanent cleanup may not occur immediately. Removal depends on
          retention rules, processing state, scheduled maintenance execution and
          infrastructure availability.
        </p>

        <p>
          Document removal does not necessarily delete information previously
          processed or retained by external AI providers and workflow
          infrastructure services.
        </p>

        <p>
          Deleting a document may prevent further retrieval of its contents or
          recovery of its associated processing data.
        </p>

        <p>
          Users should maintain independent copies of documents they consider
          important.
        </p>
      </>
    ),
  },
  {
    id: "service-availability",
    title: "Service availability",
    body: (
      <>
        <p>
          AstraMind is provided on an availability basis without a guaranteed
          service-level agreement.
        </p>

        <p>
          Document processing is designed to run asynchronously through hosted
          workflow infrastructure without requiring users to remain on the
          upload page.
        </p>

        <p>
          Uploaded documents may remain queued or experience processing
          interruptions due to workflow execution failures, infrastructure
          availability, retry delays, external provider restrictions or resource
          limits.
        </p>

        <p>
          Processing duration depends on document size, extracted text volume,
          embedding provider limits, workflow execution limits and available
          processing resources.
        </p>

        <p>
          Interrupted processing may be retried or recovered through saved
          checkpoints and scheduled maintenance. Successful recovery and
          processing completion are not guaranteed.
        </p>

        <p>
          Scanned or image-only PDF documents may not be supported when they do
          not contain extractable text. AstraMind does not currently provide
          optical character recognition.
        </p>

        <p>
          Response generation may be delayed or interrupted by external provider
          outages, request limits, token limits, model availability or
          infrastructure restrictions.
        </p>

        <p>
          Application features may be modified, temporarily restricted or
          discontinued as the project evolves.
        </p>

        <p>
          AstraMind should not be used as the sole storage location or backup
          for important documents.
        </p>
      </>
    ),
  },
  {
    id: "disclaimer",
    title: "Disclaimer of warranties",
    body: (
      <>
        <p>
          To the extent permitted by applicable law, AstraMind is provided on an
          "as is" and "as available" basis.
        </p>

        <p>
          No guarantee is provided regarding uninterrupted availability,
          processing completion, retrieval accuracy, response correctness or
          suitability for a particular purpose.
        </p>

        <p>
          Although technical measures are implemented to protect information and
          maintain application reliability, absolute security and error-free
          operation cannot be guaranteed.
        </p>

        <p>
          Nothing in these terms excludes warranties or protections that cannot
          lawfully be excluded.
        </p>
      </>
    ),
  },
  {
    id: "limitation-of-liability",
    title: "Limitation of liability",
    body: (
      <>
        <p>
          To the extent permitted by applicable law, the AstraMind project
          maintainer is not liable for indirect, incidental or consequential
          losses arising from use of the application.
        </p>

        <p>Such losses may include those associated with:</p>

        <ul>
          <li>Incorrect or incomplete AI-generated responses.</li>

          <li>Document processing failures or interruptions.</li>

          <li>Loss of uploaded or processed document data.</li>

          <li>External provider outages or service restrictions.</li>

          <li>
            Unauthorized account access resulting from compromised user
            credentials.
          </li>

          <li>Decisions made in reliance on generated responses.</li>
        </ul>

        <p>
          Nothing in these terms limits or excludes liability where such
          limitation or exclusion is prohibited by applicable law.
        </p>
      </>
    ),
  },
  {
    id: "changes-to-terms",
    title: "Changes to these terms",
    body: (
      <>
        <p>
          These Terms of Use may be updated as AstraMind's functionality,
          infrastructure, AI providers or operational practices change.
        </p>

        <p>
          The latest version will be available on this page with its
          corresponding update date.
        </p>

        <p>
          Users should review updated terms when changes are published.
          Continued use of the application is subject to the updated terms to
          the extent permitted by applicable law.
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
          For questions about these Terms of Use, application functionality or
          responsible disclosure of technical issues, contact the AstraMind
          project maintainer through the project's GitHub repository.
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
          Do not disclose passwords, API keys, private documents, account
          information or sensitive security details through public GitHub
          issues. Request an appropriate private communication channel when
          necessary.
        </p>
      </>
    ),
  },
];

export default function TermsPage() {
  return (
    <main>
      <section className="border-b border-border">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="max-w-3xl">
            <div className="mb-6 inline-flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-muted-foreground">
              <Scale className="size-4 text-primary" aria-hidden="true" />
              Legal
            </div>

            <h1 className="font-display text-5xl font-normal tracking-tight sm:text-6xl">
              Terms of Use
              <span className="text-primary">.</span>
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              Understand the conditions, responsibilities and limitations
              associated with accessing and using AstraMind.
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
            aria-label="Terms of Use sections"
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

                <div className="space-y-4 text-sm leading-relaxed text-muted-foreground sm:text-base [&_a]:inline-flex [&_a]:items-center [&_a]:gap-1 [&_a]:text-primary [&_a]:underline [&_a]:underline-offset-4 [&_a:hover]:text-primary-hover [&_li]:pl-1 [&_strong]:font-medium [&_strong]:text-foreground [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
                  {section.body}
                </div>
              </section>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border bg-card p-5 sm:p-6">
            <div className="space-y-1">
              <h2 className="font-sans text-sm font-medium tracking-normal">
                Privacy Policy
              </h2>

              <p className="text-sm text-muted-foreground">
                Learn how AstraMind processes your information.
              </p>
            </div>

            <Link
              target="_blank"
              rel="noopener noreferrer"
              href="/privacy"
              className="inline-flex items-center gap-2 text-sm font-medium text-primary transition-colors hover:text-primary-hover"
            >
              Read privacy policy
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </article>
      </div>
    </main>
  );
}
