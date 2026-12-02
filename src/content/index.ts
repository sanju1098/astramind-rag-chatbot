import {
  BookOpenCheck,
  Boxes,
  Crosshair,
  FileText,
  FlaskConical,
  FolderOpen,
  GraduationCap,
  Layers,
  MessageSquare,
  RefreshCw,
  Search,
  ShieldCheck,
  Target,
  Upload,
  Workflow,
  Zap,
  type LucideIcon,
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

export const stats: {
  end: number;
  suffix: string;
  label: string;
  icon: LucideIcon;
}[] = [
  { end: 500, suffix: " MB", label: "Maximum PDF size", icon: FileText },
  { end: 1536, suffix: "", label: "Embedding dimensions", icon: Boxes },
  { end: 5, suffix: "", label: "Default retrieval limit", icon: Target },
  { end: 3, suffix: "", label: "Steps to get started", icon: Zap },
];

export const steps: ContentItem[] = [
  {
    icon: Upload,
    title: "Add your documents",
    text: "Upload PDFs up to 500 MB to your private document library. Large files are uploaded in smaller parts for reliable transfer.",
  },
  {
    icon: Workflow,
    title: "Build your knowledge base",
    text: "Background workers extract text, prepare document chunks and generate vector embeddings. Track processing progress from your workspace.",
  },
  {
    icon: MessageSquare,
    title: "Start a conversation",
    text: "Ask questions naturally and receive answers informed by relevant passages from your processed documents.",
  },
];

export const features: ContentItem[] = [
  {
    icon: Search,
    title: "Semantic search",
    text: "Find relevant information based on meaning and context rather than relying on exact keyword matches.",
  },
  {
    icon: FileText,
    title: "Large PDF support",
    text: "Upload PDFs up to 500 MB per file using chunked transfers, subject to your available storage quota.",
  },
  {
    icon: Workflow,
    title: "Background processing",
    text: "Documents continue processing after the upload finishes, even when you navigate away or close the browser.",
  },
  {
    icon: RefreshCw,
    title: "Resumable processing",
    text: "Persistent checkpoints, automatic retries and job recovery help resume interrupted document processing.",
  },
  {
    icon: ShieldCheck,
    title: "Private knowledge base",
    text: "Account-based authentication and user-scoped retrieval keep your document library separate from other users.",
  },
  {
    icon: MessageSquare,
    title: "Streaming responses",
    text: "Read answers as they are generated for a responsive and natural conversational experience.",
  },
];

export const capabilities: ContentItem[] = [
  {
    icon: BookOpenCheck,
    title: "Document-grounded responses",
    text: "Relevant passages are retrieved from your processed documents and provided as context before the model generates an answer.",
  },
  {
    icon: Layers,
    title: "Persistent vector embeddings",
    text: "Document chunks are converted into 1,536-dimensional Gemini embeddings and stored in PostgreSQL using pgvector.",
  },
  {
    icon: Crosshair,
    title: "Relevant passage retrieval",
    text: "Vector similarity search identifies relevant document passages within your own knowledge base.",
  },
  {
    icon: FolderOpen,
    title: "Document lifecycle management",
    text: "Manage uploads, monitor processing status, retry failed jobs and remove documents from your library.",
  },
];

export const useCases: ContentItem[] = [
  {
    icon: FlaskConical,
    title: "Research papers",
    text: "Explore research findings, understand methodologies and extract key information from academic papers.",
  },
  {
    icon: FileText,
    title: "Product documentation",
    text: "Find answers across technical manuals, product guides and reference documents without searching every page.",
  },
  {
    icon: GraduationCap,
    title: "Learning materials",
    text: "Review course notes, understand complex concepts and explore topics through natural conversations.",
  },
];

export const quickStartContent = [
  "Sign in to your AstraMind account",
  "Upload a PDF to your document library",
  "Wait for background processing to complete",
  "Open Chat and start asking questions",
];

export const infrastructure = [
  {
    name: "Next.js",
    description: "Application framework",
  },
  {
    name: "Google Gemini",
    description: "Generation and embeddings",
  },
  {
    name: "Neon",
    description: "PostgreSQL and pgvector",
  },
  {
    name: "Node.js",
    description: "Background workers",
  },
  {
    name: "Vercel",
    description: "Web application hosting",
  },
];
