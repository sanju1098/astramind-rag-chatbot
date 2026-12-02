import {
  ArrowRight,
  ArrowUpRight,
  Check,
  FileText,
  MessageSquare,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { ChatDemo } from "@/components/chat-demo";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import {
  capabilities,
  features,
  infrastructure,
  stats,
  steps,
  useCases,
} from "@/content";
import { SectionHeading } from "@/components/section-heading";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col">
      <Section innerClassName="py-16 sm:py-20 lg:py-28">
        <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <div className="min-w-0 space-y-7">
            <div className="flex items-center gap-2">
              <span className="size-1.5 rounded-full bg-primary" />
              <span className="text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">
                Your personal knowledge workspace
              </span>
            </div>

            <h1 className="max-w-2xl font-display text-5xl font-normal leading-[1.08] tracking-tight sm:text-6xl xl:text-7xl">
              Turn documents into{" "}
              <span className="text-primary">understanding.</span>
            </h1>
            <p className="max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
              Upload your PDFs, ask meaningful questions and discover answers
              grounded in your own documents. Your knowledge, accessible through
              conversation.
            </p>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                asChild
                size="lg"
                className="h-11 px-5 hover:bg-primary-hover"
              >
                <Link href="/chat">
                  Start chatting
                  <ArrowUpRight className="size-4" />
                </Link>
              </Button>

              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-11 border-border bg-transparent px-5"
              >
                <Link href="/upload">
                  <Upload className="size-4" />
                  Upload documents
                </Link>
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs text-muted-foreground sm:text-sm">
              <span className="flex items-center gap-1.5">
                <Check aria-hidden="true" className="size-3.5 text-success" />
                Private document library
              </span>
              <span className="flex items-center gap-1.5">
                <Check aria-hidden="true" className="size-3.5 text-success" />
                Background processing
              </span>
            </div>
          </div>

          <div className="min-w-0">
            <ChatDemo />
          </div>
        </div>
      </Section>

      <section
        aria-label="Technical specifications"
        className="border-y border-border"
      >
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <dl className="grid grid-cols-2 divide-x divide-border lg:grid-cols-4">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="flex flex-col-reverse gap-2 px-5 py-7 text-center first:border-l-0 sm:px-8 sm:py-9"
              >
                <dt className="text-xs text-muted-foreground sm:text-sm">
                  {stat.label}
                </dt>
                <dd className="font-display text-3xl font-normal tracking-tight tabular-nums sm:text-4xl">
                  {stat.end.toLocaleString("en-US")}
                  {stat.suffix}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <Section innerClassName="py-16 lg:py-24">
        <SectionHeading
          eyebrow="The workflow"
          title="From documents to answers."
          text="Three simple steps to make your documents searchable and conversational."
        />

        <ol className="grid gap-8 md:grid-cols-3 md:gap-10">
          {steps.map((step, index) => (
            <li key={step.title} className="border-t border-border pt-6">
              <div className="mb-8 flex items-center justify-between">
                <span className="font-mono text-sm text-primary">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <step.icon
                  aria-hidden="true"
                  className="size-5 text-muted-foreground"
                  strokeWidth={1.5}
                />
              </div>

              <h3 className="font-sans text-lg font-medium tracking-normal">
                {step.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                {step.text}
              </p>
            </li>
          ))}
        </ol>
      </Section>

      <Section
        className="border-y border-border bg-card/40"
        innerClassName="py-16 lg:py-24"
      >
        <SectionHeading
          eyebrow="Built for your documents"
          title="Everything you need. Nothing you don't."
          text="A focused workspace for managing documents, retrieving information and exploring your knowledge."
        />

        <div className="grid overflow-hidden rounded-lg border border-border bg-border gap-px sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <article
              key={feature.title}
              className="flex flex-col bg-card p-6 transition-colors hover:bg-accent/60 sm:p-8"
            >
              <feature.icon
                aria-hidden="true"
                className="mb-6 size-6 text-muted-foreground"
                strokeWidth={1.5}
              />
              <h3 className="font-sans text-lg font-medium tracking-normal">
                {feature.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                {feature.text}
              </p>
            </article>
          ))}
        </div>
      </Section>

      <Section innerClassName="py-16 lg:py-24">
        <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-20">
          <div>
            <span className="text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">
              Under the hood
            </span>

            <h2 className="mt-4 font-display text-4xl font-normal leading-tight sm:text-5xl">
              More than a <span className="text-primary">PDF reader.</span>
            </h2>
            <p className="mt-5 max-w-md text-base leading-relaxed text-muted-foreground">
              AstraMind combines document processing, vector search and language
              models to make your information easier to explore.
            </p>

            <Button asChild variant="link" className="mt-5 h-auto px-0">
              <Link href="/about">
                Learn how AstraMind works
                <ArrowRight className="size-4" />
              </Link>
            </Button>
          </div>

          <div className="divide-y divide-border border-y border-border">
            {capabilities.map((capability) => (
              <article
                key={capability.title}
                className="flex items-start gap-4 py-6"
              >
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-card">
                  <capability.icon
                    aria-hidden="true"
                    className="size-5 text-muted-foreground"
                    strokeWidth={1.5}
                  />
                </div>

                <div>
                  <h3 className="font-sans text-base font-medium tracking-normal">
                    {capability.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground sm:text-base">
                    {capability.text}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </Section>

      <Section
        className="border-y border-border"
        innerClassName="py-16 lg:py-24"
      >
        <SectionHeading
          eyebrow="Made for curious minds"
          title="Read less. Understand more."
          text="Explore information across the documents you work with every day."
        />

        <div className="grid gap-8 md:grid-cols-3 md:gap-10">
          {useCases.map((useCase) => (
            <article
              key={useCase.title}
              className="border-t border-border pt-6"
            >
              <useCase.icon
                aria-hidden="true"
                className="mb-6 size-6 text-primary"
                strokeWidth={1.5}
              />

              <h3 className="font-sans text-lg font-medium tracking-normal">
                {useCase.title}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                {useCase.text}
              </p>
            </article>
          ))}
        </div>
      </Section>

      <Section innerClassName="py-12 lg:py-16">
        <div className="space-y-7">
          <p className="text-center text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">
            Built with modern infrastructure
          </p>

          <ul className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
            {infrastructure.map((technology) => (
              <li key={technology.name} className="space-y-1.5 text-center">
                <p className="text-lg font-medium tracking-tight text-foreground">
                  {technology.name}
                </p>
                <p className="text-xs text-muted-foreground">
                  {technology.description}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </Section>

      <Section innerClassName="pb-16 pt-4 lg:pb-24">
        <div className="flex flex-col items-start justify-between gap-8 rounded-xl border border-border bg-card p-8 sm:p-10 lg:flex-row lg:items-center lg:p-12">
          <div className="max-w-xl">
            <div className="mb-5 flex size-11 items-center justify-center rounded-lg border border-border bg-background">
              <FileText
                aria-hidden="true"
                className="size-5 text-primary"
                strokeWidth={1.5}
              />
            </div>

            <h2 className="font-display text-3xl font-normal tracking-tight sm:text-4xl">
              Start with a document.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-muted-foreground">
              Upload your first PDF and turn your documents into a searchable
              knowledge base.
            </p>
          </div>

          <div className="flex w-full shrink-0 flex-col gap-3 sm:w-auto sm:flex-row">
            <Button asChild size="lg" className="h-11 hover:bg-primary-hover">
              <Link href="/upload">
                Upload your first PDF
                <ArrowUpRight className="size-4" />
              </Link>
            </Button>

            <Button
              asChild
              size="lg"
              variant="outline"
              className="h-11 border-border bg-transparent"
            >
              <Link href="/chat">
                <MessageSquare className="size-4" />
                Open chat
              </Link>
            </Button>
          </div>
        </div>
      </Section>
    </main>
  );
}
