import {
  BookOpenCheck,
  Boxes,
  Crosshair,
  FileText,
  FlaskConical,
  FolderOpen,
  GraduationCap,
  Layers,
  type LucideIcon,
  MessageSquare,
  RefreshCw,
  Search,
  ShieldCheck,
  Target,
  Upload,
  Workflow,
  Zap,
} from "lucide-react";

type ContentItem = {
  title: string;
  text: string;
  icon: LucideIcon;
};

export const demos = [
  {
    label: "Contract",
    file: "contract.pdf",
    q: "What is the termination notice period?",
    a: "Either party can terminate with 30 days of written notice. Termination for cause requires a written breach notice and a 14-day cure period.",
  },
  {
    label: "Research",
    file: "research-paper.pdf",
    q: "What were the main findings?",
    a: "The treatment group improved on every primary measure. The effect was strongest in the first eight weeks and held through the follow-up period.",
  },
  {
    label: "Study notes",
    file: "biology-notes.pdf",
    q: "Explain photosynthesis in simple terms.",
    a: "Plants use sunlight to convert water and carbon dioxide into sugar for energy. Oxygen is released as a by-product of this process.",
  },
];

export const steps: ContentItem[] = [
  {
    icon: Upload,
    title: "Add your documents",
    text: "Upload PDFs up to 20 MB each and bring your reading materials into a single workspace.",
  },
  {
    icon: Workflow,
    title: "Prepare your library",
    text: "Your documents are queued for background processing, where text is extracted and prepared for semantic search.",
  },
  {
    icon: MessageSquare,
    title: "Start exploring",
    text: "Once your documents are ready, open a conversation and discover what your documents have to say.",
  },
];

export const features: ContentItem[] = [
  {
    icon: Search,
    title: "Search by meaning",
    text: "Find the information you need without remembering the exact words used in a document.",
  },
  {
    icon: FileText,
    title: "Your documents, organized",
    text: "Build a personal library of research papers, reports, study materials and technical documentation with PDFs up to 20 MB each.",
  },
  {
    icon: Workflow,
    title: "Background document processing",
    text: "Documents are prepared independently of the upload request, allowing you to continue exploring your existing library while new documents are processed.",
  },
  {
    icon: RefreshCw,
    title: "Resumable document processing",
    text: "Saved processing checkpoints allow interrupted jobs to resume from completed stages when recovery is available.",
  },
  {
    icon: ShieldCheck,
    title: "A workspace of your own",
    text: "Keep your reading materials organized within your personal account and choose which documents remain in your library.",
  },
  {
    icon: MessageSquare,
    title: "Real-time conversations",
    text: "Ask questions in your own words, receive streamed responses and explore your documents through interactive follow-up conversations.",
  },
];

export const useCases: ContentItem[] = [
  {
    icon: FlaskConical,
    title: "Research and analysis",
    text: "Compare findings, examine research methods and uncover important observations buried inside academic publications.",
  },
  {
    icon: FileText,
    title: "Professional documentation",
    text: "Understand product requirements, investigate technical references and find specific instructions across detailed manuals.",
  },
  {
    icon: GraduationCap,
    title: "Learning and revision",
    text: "Break down difficult concepts, revisit important topics and prepare for assessments using your existing study materials.",
  },
];

export const stats: {
  end: number;
  suffix: string;
  label: string;
  icon: LucideIcon;
}[] = [
  {
    end: 20,
    suffix: " MB",
    label: "Maximum PDF size",
    icon: FileText,
  },
  {
    end: 1536,
    suffix: "",
    label: "Embedding dimensions",
    icon: Boxes,
  },
  {
    end: 10,
    suffix: "",
    label: "Default retrieval limit",
    icon: Target,
  },
  {
    end: 3,
    suffix: "",
    label: "Steps to get started",
    icon: Zap,
  },
];

export const capabilities: ContentItem[] = [
  {
    icon: BookOpenCheck,
    title: "Document-grounded responses",
    text: "Relevant document passages provide additional context during language model generation.",
  },
  {
    icon: Layers,
    title: "Persistent vector embeddings",
    text: "Semantic representations of document content are persisted for subsequent retrieval.",
  },
  {
    icon: Crosshair,
    title: "Relevant passage retrieval",
    text: "Similarity-based queries identify eligible document chunks that match the meaning of a question.",
  },
  {
    icon: FolderOpen,
    title: "Document lifecycle management",
    text: "Document records support processing states, progress tracking, recovery operations and removal.",
  },
];

export const quickStartContent = [
  "Sign in to your AstraMind account",
  "Select a PDF from your device",
  "Wait until the document is ready",
  "Open Chat and ask a question",
];

export const infrastructure = [
  {
    name: "Next.js",
    description: "Full-stack application framework",
  },
  {
    name: "Google Gemini",
    description: "Document and query embeddings",
  },
  {
    name: "Groq",
    description: "Low-latency AI response generation",
  },
  {
    name: "Neon PostgreSQL",
    description: "Persistent storage and vector retrieval",
  },
  {
    name: "Vercel",
    description: "Application hosting and serverless infrastructure",
  },
  {
    name: "Vercel Workflow",
    description: "Durable background document processing",
  },
  {
    name: "Vercel Cron",
    description: "Scheduled maintenance and queued job recovery",
  },
  {
    name: "Docker",
    description: "Optional containerized local processing",
  },
];
