import { ArrowUpRight, Scale } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Terms of Use",
  description:
    "Understand the conditions, responsibilities and limitations associated with using AstraMind.",
};

const lastUpdated = "2 December 2026";

const sections: {
  id: string;
  title: string;
  body: ReactNode;
}[] = [
  {
    id: "acceptance",
    title: "Acceptance of terms",
    body: (
      <p>
        By accessing or using AstraMind, you agree to these Terms of Use. If you
        do not agree with these terms, you should discontinue use of the
        application.
      </p>
    ),
  },
  {
    id: "service",
    title: "The service",
    body: (
      <>
        <p>
          AstraMind is a personal project that allows users to upload PDF
          documents and ask questions using retrieval-augmented generation and
          AI-assisted responses.
        </p>

        <p>
          Documents are prepared through background processing and become
          available for retrieval after processing is successfully completed.
        </p>

        <p>
          The application is provided on an as-available basis. Features,
          availability and usage limits may change as the project evolves.
        </p>
      </>
    ),
  },
  {
    id: "accounts",
    title: "Account responsibilities",
    body: (
      <>
        <p>
          An authenticated account is required to upload, manage and interact
          with your documents.
        </p>

        <p>You are responsible for:</p>

        <ul className="list-disc space-y-2 pl-5">
          <li>Providing accurate information when creating your account.</li>
          <li>Maintaining the confidentiality of your credentials.</li>
          <li>
            Taking reasonable precautions against unauthorized access to your
            account.
          </li>
          <li>
            Using only accounts and documents that you are authorized to access.
          </li>
        </ul>
      </>
    ),
  },
  {
    id: "content-ownership",
    title: "Content ownership and permissions",
    body: (
      <>
        <p>
          You retain any ownership rights you hold in the documents you upload
          to AstraMind.
        </p>

        <p>
          By submitting a document, you confirm that you have the necessary
          rights and permissions to upload and process its contents.
        </p>

        <p>
          You grant AstraMind permission to process your submitted content as
          necessary to provide the requested functionality, including text
          extraction, temporary storage, embedding generation, retrieval and
          AI-assisted responses.
        </p>

        <p>
          This permission does not transfer ownership of your documents to
          AstraMind.
        </p>

        <p>
          Do not submit confidential, sensitive or third-party information
          unless you are authorized to process and share it with the external
          services involved in providing the application.
        </p>
      </>
    ),
  },
  {
    id: "usage-limits",
    title: "Usage and resource limits",
    body: (
      <>
        <p>
          AstraMind applies resource limits to manage application availability
          and processing capacity. The current default limits include:
        </p>

        <ul className="list-disc space-y-2 pl-5">
          <li>PDF files up to 500 MB per document.</li>
          <li>Up to 1 GB of document storage per account.</li>
          <li>Up to 20 documents per account.</li>
          <li>Limits on active document processing jobs.</li>
          <li>
            Request rate limits for upload, chat and document management
            operations.
          </li>
        </ul>

        <p>
          Uploading a document within the permitted size limit does not
          guarantee successful processing. Document complexity, available
          resources and external service availability may affect the outcome.
        </p>

        <p>
          These limits may be adjusted to maintain application stability and
          manage resource usage.
        </p>
      </>
    ),
  },
  {
    id: "acceptable-use",
    title: "Acceptable use",
    body: (
      <>
        <p>You agree not to use AstraMind to:</p>

        <ul className="list-disc space-y-2 pl-5">
          <li>
            Upload unlawful content or material that infringes the rights of
            others.
          </li>
          <li>Submit malicious, corrupted or intentionally harmful files.</li>
          <li>
            Attempt to access another user's account, documents or associated
            data without authorization.
          </li>
          <li>
            Circumvent authentication, storage quotas, request limits or other
            application controls.
          </li>
          <li>
            Generate excessive automated requests or intentionally overload
            processing resources.
          </li>
          <li>
            Exploit vulnerabilities or interfere with the normal operation of
            the application.
          </li>
        </ul>

        <p>
          Access may be restricted when necessary to address misuse, security
          concerns or excessive resource consumption.
        </p>
      </>
    ),
  },
  {
    id: "ai-responses",
    title: "AI-generated responses",
    body: (
      <>
        <p>
          Responses are generated using an AI model with context retrieved from
          processed documents. Generated answers may contain inaccuracies,
          omissions or incorrect interpretations.
        </p>

        <p>
          You are responsible for verifying important information against its
          original source before relying on it.
        </p>

        <p>
          AstraMind is not a substitute for qualified professional advice.
          AI-generated responses should not be treated as authoritative legal,
          medical or financial guidance.
        </p>
      </>
    ),
  },
  {
    id: "document-removal",
    title: "Document removal and account access",
    body: (
      <>
        <p>
          You can remove documents associated with your account through the
          document management interface.
        </p>

        <p>
          Removed documents are excluded from subsequent retrieval requests.
          Associated stored data is cleaned up according to the application's
          retention and maintenance policies.
        </p>

        <p>
          AstraMind may restrict access or remove content when reasonably
          necessary to address security concerns, misuse, legal obligations or
          application resource constraints.
        </p>

        <p>
          Further information about data retention is available in the{" "}
          <Link
            target="_blank"
            rel="noopener noreferrer"
            href="/privacy"
            className="font-medium text-primary underline underline-offset-4 transition-colors hover:text-primary-hover"
          >
            Privacy Policy
          </Link>
          .
        </p>
      </>
    ),
  },
  {
    id: "availability",
    title: "Service availability",
    body: (
      <>
        <p>
          AstraMind depends on database infrastructure, background processing
          services and external AI services.
        </p>

        <p>
          Maintenance, processing failures, service interruptions or resource
          restrictions may temporarily affect application functionality.
          Continuous availability and successful processing are not guaranteed.
        </p>

        <p>
          You should retain independent copies of important documents rather
          than relying on AstraMind as your primary file storage or backup
          service.
        </p>
      </>
    ),
  },
  {
    id: "warranty",
    title: "Disclaimer of warranties",
    body: (
      <p>
        To the extent permitted by applicable law, AstraMind is provided as is
        and as available, without express or implied warranties regarding
        accuracy, reliability, availability or fitness for a particular purpose.
      </p>
    ),
  },
  {
    id: "liability",
    title: "Limitation of liability",
    body: (
      <>
        <p>
          To the extent permitted by applicable law, the author of AstraMind is
          not liable for losses or damages arising from the use of the
          application, including data loss, service interruptions or decisions
          based on AI-generated responses.
        </p>

        <p>
          Nothing in these terms is intended to exclude liability or restrict
          rights that cannot lawfully be excluded or restricted.
        </p>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes to these terms",
    body: (
      <p>
        These terms may be revised as the application develops. The revision
        date displayed on this page indicates when the terms were last updated.
        Continued use following an applicable update constitutes acceptance of
        the revised terms, subject to applicable law.
      </p>
    ),
  },
  {
    id: "contact",
    title: "Contact",
    body: (
      <>
        <p>
          For general questions about these terms or application functionality,
          you can contact the project through its GitHub repository.
        </p>

        <a
          href="https://github.com/sanju1098/astramind-rag/issues"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-medium text-primary transition-colors hover:text-primary-hover"
        >
          Open a GitHub issue
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </a>

        <p>
          GitHub issues are public. Do not include passwords, credentials,
          private documents or other sensitive information.
        </p>
      </>
    ),
  },
];

export default function TermsPage() {
  return (
    <main className="flex flex-1 flex-col">
      <section className="border-b border-border">
        <div className="container mx-auto px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <div className="mb-6 flex items-center gap-2">
              <Scale
                aria-hidden="true"
                className="size-4 text-primary"
                strokeWidth={1.5}
              />
              <span className="text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">
                Legal
              </span>
            </div>

            <h1 className="font-display text-5xl font-normal leading-tight tracking-tight sm:text-6xl">
              Terms of Use
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              The conditions and responsibilities associated with accessing and
              using AstraMind.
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
              aria-label="Terms of Use contents"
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
                target="_blank"
                rel="noopener noreferrer"
                href="/privacy"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-primary transition-colors hover:text-primary-hover"
              >
                Privacy Policy
                <ArrowUpRight aria-hidden="true" className="size-4" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
