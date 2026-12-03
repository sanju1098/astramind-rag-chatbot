import {
  ArrowUpRight,
  Check,
  FileText,
  MessageSquare,
  Upload,
} from "lucide-react";
import Link from "next/link";
import { ChatDemo } from "@/components/chat-demo";
import { SectionHeading } from "@/components/section-heading";
import { Section } from "@/components/section";
import { Button } from "@/components/ui/button";
import { features, steps, useCases } from "@/content";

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
              Go beyond reading PDFs. Explore your documents, uncover meaningful
              insights and get real-time answers through natural conversations.
            </p>

            <div className="flex flex-col gap-3 sm:flex-row">
              <Button asChild size="lg" className="h-11 px-5">
                <Link href="/chat">
                  Start chatting
                  <ArrowUpRight className="size-4" />
                </Link>
              </Button>

              <Button asChild size="lg" variant="outline" className="h-11 px-5">
                <Link href="/upload">
                  <Upload className="size-4" />
                  Upload documents
                </Link>
              </Button>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs text-muted-foreground sm:text-sm">
              <span className="flex items-center gap-1.5">
                <Check aria-hidden="true" className="size-3.5 text-success" />
                Your own document library
              </span>

              <span className="flex items-center gap-1.5">
                <Check aria-hidden="true" className="size-3.5 text-success" />
                Real-time streamed responses
              </span>

              <span className="flex items-center gap-1.5">
                <Check aria-hidden="true" className="size-3.5 text-success" />
                PDFs up to 20 MB
              </span>
            </div>
          </div>

          <div className="min-w-0">
            <ChatDemo />
          </div>
        </div>
      </Section>

      <Section
        className="border-t border-border"
        innerClassName="py-16 lg:py-24"
      >
        <SectionHeading
          eyebrow="Getting started"
          title="From documents to answers."
          text="A simple experience that takes you from your first upload to your first conversation."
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
                  className="size-6 text-muted-foreground"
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
          eyebrow="The experience"
          title="Everything you need. Nothing you don't."
          text="Spend less time looking for information and more time understanding what matters."
        />

        <div className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <article
              key={feature.title}
              className="group flex flex-col bg-card p-6 transition-colors hover:bg-accent/60 sm:p-8"
            >
              <feature.icon
                aria-hidden="true"
                className="mb-6 size-6 text-muted-foreground transition-colors group-hover:text-primary"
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
        <SectionHeading
          eyebrow="Made for curious minds"
          title="Read less. Understand more."
          text="Discover new ways to work with the information you encounter every day."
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

      <Section
        className="border-t border-border"
        innerClassName="py-16 lg:py-24"
      >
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
              Bring a question you have been meaning to answer. Your next
              discovery could be hidden inside a document you already have.
            </p>
          </div>

          <div className="flex w-full shrink-0 flex-col gap-3 sm:w-auto sm:flex-row">
            <Button asChild size="lg" className="h-11">
              <Link href="/upload">
                Upload your first PDF
                <ArrowUpRight className="size-4" />
              </Link>
            </Button>

            <Button asChild size="lg" variant="outline" className="h-11">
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
