"use client";

import { useChat } from "@ai-sdk/react";
import {
  ArrowUpRight,
  Asterisk,
  BookOpen,
  Check,
  Copy,
  FileText,
  Layers,
  Plus,
  RotateCcw,
  Search,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import { Loader } from "@/components/ai-elements/loader";
import { Message, MessageContent } from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputBody,
  PromptInputFooter,
  type PromptInputMessage,
  PromptInputSubmit,
  PromptInputTextarea,
} from "@/components/ai-elements/prompt-input";
import { Response } from "@/components/ai-elements/response";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { SECURITY_CONFIG } from "@/lib/security-config";

const suggestions = [
  {
    icon: FileText,
    title: "Summarize documents",
    description: "Understand the essentials",
    prompt: "Summarize the key points in my documents.",
  },
  {
    icon: BookOpen,
    title: "Explain a concept",
    description: "Make complex ideas clearer",
    prompt: "Explain the main concepts in my documents in simple terms.",
  },
  {
    icon: Search,
    title: "Find key insights",
    description: "Explore important details",
    prompt: "What are the most important findings in my documents?",
  },
  {
    icon: Layers,
    title: "Compare information",
    description: "Discover connections",
    prompt: "Compare the information across my uploaded documents.",
  },
];

function CopyResponse({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const [failed, setFailed] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setFailed(false);
    } catch {
      setFailed(true);
      setCopied(false);
    }
  };

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      onClick={handleCopy}
      className="h-8 gap-1.5 px-2 text-xs text-muted-foreground"
      aria-label="Copy response"
    >
      {copied ? (
        <Check className="size-3.5 text-success" />
      ) : (
        <Copy className="size-3.5" />
      )}
      {failed ? "Copy failed" : copied ? "Copied" : "Copy"}
    </Button>
  );
}

export default function RAGChatBot() {
  const [input, setInput] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const {
    messages,
    sendMessage,
    status,
    error,
    stop,
    regenerate,
    setMessages,
    clearError,
  } = useChat();

  const busy = status === "submitted" || status === "streaming";
  const lastMessage = messages.at(-1);
  const hasAssistantText =
    lastMessage?.role === "assistant" &&
    lastMessage.parts.some((part) => part.type === "text" && part.text.trim());

  const waitingForResponse =
    status === "submitted" || (status === "streaming" && !hasAssistantText);

  const handleSubmit = (message: PromptInputMessage) => {
    const text = message.text?.trim();

    if (!text || busy) return;
    if (text.length > SECURITY_CONFIG.MAX_MESSAGE_LENGTH) {
      setInputError("Your message exceeds the maximum length.");
      return;
    }

    clearError();
    setInputError(null);
    setInput("");
    void sendMessage({ text });
  };

  const handleNewChat = () => {
    if (busy) return;

    setMessages([]);
    setInput("");
    setInputError(null);
    clearError();
    textareaRef.current?.focus();
  };

  const handleSuggestion = (prompt: string) => {
    setInput(prompt);
    setInputError(null);
    textareaRef.current?.focus();
  };

  const handleRegenerate = () => {
    if (busy || messages.length === 0) return;
    clearError();
    void regenerate();
  };

  return (
    <main className="flex h-[calc(100dvh-4rem)] min-h-0 flex-col overflow-hidden">
      <header className="shrink-0 border-b">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border bg-card">
              <Asterisk className="size-5 text-primary" />
            </div>

            <div className="min-w-0">
              <h1 className="truncate font-sans text-sm font-medium">
                Chat workspace
              </h1>
              <p className="truncate text-xs text-muted-foreground">
                Your document library
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleNewChat}
            disabled={busy || messages.length === 0}
          >
            <Plus className="size-4" />
            New chat
          </Button>
        </div>
      </header>

      {messages.length === 0 ? (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto flex min-h-full max-w-3xl flex-col justify-center px-4 py-10 sm:px-6">
            <div className="mb-6 flex size-12 items-center justify-center rounded-xl border bg-card">
              <Asterisk className="size-7 text-primary" />
            </div>

            <h2 className="font-display text-4xl leading-tight tracking-tight sm:text-5xl">
              What would you like
              <span className="block text-primary">to understand?</span>
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
              Explore your documents, discover insights and find answers in your
              own words.
            </p>

            <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {suggestions.map((suggestion) => {
                const Icon = suggestion.icon;
                return (
                  <button
                    key={suggestion.title}
                    type="button"
                    onClick={() => handleSuggestion(suggestion.prompt)}
                    className="group rounded-lg border bg-card p-4 text-left transition-colors hover:border-muted-foreground/50 hover:bg-accent"
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <Icon className="size-5 text-primary" />

                      <ArrowUpRight className="size-4 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
                    </div>
                    <p className="text-sm font-medium">{suggestion.title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {suggestion.description}
                    </p>
                  </button>
                );
              })}
            </div>

            <div className="mt-6">
              <Link
                href="/upload"
                className="inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                Manage your documents
                <ArrowUpRight className="size-3.5" />
              </Link>
            </div>
          </div>
        </div>
      ) : (
        <Conversation className="min-h-0 flex-1">
          <ConversationContent className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-8 sm:px-6">
            {messages.map((message) => {
              const text = message.parts
                .filter((part) => part.type === "text")
                .map((part) => part.text)
                .join("");

              if (!text.trim()) return null;

              const isUser = message.role === "user";
              const isLast = message.id === lastMessage?.id;
              return (
                <Message key={message.id} from={message.role}>
                  {!isUser && (
                    <div className="mb-3 flex items-center gap-2">
                      <div className="flex size-7 items-center justify-center rounded-md border bg-card">
                        <Asterisk className="size-4 text-primary" />
                      </div>
                      <span className="text-sm font-medium">AstraMind</span>
                    </div>
                  )}

                  <MessageContent variant="flat">
                    {isUser ? (
                      <p className="whitespace-pre-wrap wrap-break-word">
                        {text}
                      </p>
                    ) : (
                      <Response>{text}</Response>
                    )}
                  </MessageContent>

                  {!isUser && (!busy || !isLast) && (
                    <div className="mt-2 flex items-center gap-1">
                      <CopyResponse key={text} text={text} />
                      {isLast && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={busy}
                          onClick={handleRegenerate}
                          className="h-8 gap-1.5 px-2 text-xs text-muted-foreground"
                        >
                          <RotateCcw className="size-3.5" />
                          Regenerate
                        </Button>
                      )}
                    </div>
                  )}
                </Message>
              );
            })}

            {waitingForResponse && (
              <Loader
                label={
                  status === "submitted"
                    ? "Searching your documents..."
                    : "Preparing your answer..."
                }
              />
            )}
          </ConversationContent>

          <ConversationScrollButton />
        </Conversation>
      )}

      <div className="shrink-0 bg-background px-4 pb-4 pt-2 sm:px-6">
        <div className="mx-auto max-w-3xl space-y-3">
          {(error || inputError) && (
            <Alert variant="destructive">
              <AlertDescription className="space-y-2">
                <p>
                  {inputError ||
                    "Unable to generate a response. Please try again shortly."}
                </p>

                {error && messages.length > 0 && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busy}
                    onClick={handleRegenerate}
                  >
                    <RotateCcw className="size-3.5" />
                    Try again
                  </Button>
                )}
              </AlertDescription>
            </Alert>
          )}

          <PromptInput
            onSubmit={handleSubmit}
            maxFiles={0}
            className="chat-composer"
          >
            <PromptInputBody>
              <PromptInputTextarea
                ref={textareaRef}
                value={input}
                onChange={(event) => {
                  setInput(event.target.value);
                  setInputError(null);
                }}
                maxLength={SECURITY_CONFIG.MAX_MESSAGE_LENGTH}
                placeholder="Ask anything about your documents..."
                aria-label="Your question"
                className="min-h-20 max-h-40 resize-none px-4 py-4 text-sm sm:text-base"
              />
            </PromptInputBody>

            <PromptInputFooter className="justify-between gap-2 px-3 pb-3">
              <Link
                href="/upload"
                className="inline-flex items-center gap-2 text-xs text-muted-foreground transition-colors hover:text-foreground"
              >
                <FileText className="size-4" />
                <span className="hidden sm:inline">Document library</span>
                <span className="sm:hidden">Documents</span>
              </Link>

              <div className="flex items-center gap-3">
                <div
                  className="flex items-center gap-1.5 text-xs text-muted-foreground"
                  title="Response generation powered by Groq"
                >
                  <Zap className="size-3.5" aria-hidden="true" />
                  <span className="hidden sm:inline">Powered by Groq</span>
                  <span className="sm:hidden">Groq</span>
                </div>

                <PromptInputSubmit
                  status={status}
                  type={busy ? "button" : "submit"}
                  onClick={busy ? () => void stop() : undefined}
                  disabled={!busy && !input.trim()}
                  aria-label={busy ? "Stop generation" : "Send message"}
                  className="size-9 rounded-md"
                />
              </div>
            </PromptInputFooter>
          </PromptInput>

          <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
            AI-generated answers may be inaccurate. Verify important
            information.{" "}
            <Link
              target="_blank"
              rel="noopener noreferrer"
              href="/privacy"
              className="underline underline-offset-2 transition-colors hover:text-foreground"
            >
              Privacy Policy
            </Link>
          </p>
        </div>
      </div>
    </main>
  );
}
