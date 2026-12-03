"use client";

import {
  type ChangeEvent,
  type DragEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  CloudUpload,
  FileText,
  Loader2,
  RefreshCw,
  Trash2,
  X,
} from "lucide-react";
import { FileStatusBadge } from "@/components/file-status";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { FileStatus } from "@/lib/db-schema";
import { SECURITY_CONFIG } from "@/lib/security-config";
import { StorageUsage } from "@/lib/storage-usage";
import { uploadPdf } from "@/lib/upload-client";
import { MAX_FILE_SIZE, validatePdfFile } from "@/lib/upload-config";
import { cn } from "@/lib/utils";
import {
  deleteUploadedFile,
  getUploadedFiles,
  retryUploadedFile,
} from "./actions";

type UploadedFile = {
  id: number;
  name: string;
  type: string;
  size: number;
  formattedSize: string;
  status: FileStatus;
  progress: number;
  chunkCount: number;
  processedChunks: number;
  attemptCount: number;
  maxAttempts: number;
  nextRetryAt: Date | null;
  errorMessage: string | null;
  createdAt: Date;
  updatedAt: Date;
  processingStartedAt: Date | null;
  processingCompletedAt: Date | null;
  chunksPrepared: boolean;
  dataPurgedAt: Date | null;
};

type Notice = { type: "error" | "success"; text: string };
type PageItem = number | "start-ellipsis" | "end-ellipsis";

const PAGE_SIZE = 5;
const POLLING_INTERVAL_MS = 90_000;
const MAX_FILE_SIZE_MB = MAX_FILE_SIZE / (1024 * 1024);

const ACTIVE_STATUSES: FileStatus[] = ["uploading", "queued", "processing"];

function getPageItems(current: number, total: number): PageItem[] {
  if (total <= 5) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }

  const items: PageItem[] = [1];

  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);

  if (left > 2) {
    items.push("start-ellipsis");
  }

  for (let index = left; index <= right; index++) {
    items.push(index);
  }

  if (right < total - 1) {
    items.push("end-ellipsis");
  }

  items.push(total);

  return items;
}

function formatDate(date: Date | string) {
  return new Date(date).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatSize(bytes: number) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function Panel({
  title,
  meta,
  children,
  footer,
}: {
  title: string;
  meta?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <section className="min-w-0 overflow-hidden rounded-lg border border-border bg-card">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-4 sm:px-5">
        <h2 className="font-sans text-sm font-medium tracking-normal">
          {title}
        </h2>

        {meta}
      </header>

      {children}

      {footer}
    </section>
  );
}

function SummaryCard({
  label,
  value,
  className,
  isLoading = false,
}: {
  label: string;
  value: number;
  className?: string;
  isLoading?: boolean;
}) {
  return (
    <div className="min-w-0 bg-card p-4 sm:p-5">
      <p className="text-xs text-muted-foreground sm:text-sm">{label}</p>

      {isLoading ? (
        <Skeleton className="mt-3 h-8 w-12" />
      ) : (
        <p
          className={cn(
            "mt-2 font-display text-3xl font-normal tabular-nums sm:text-4xl",
            className,
          )}
        >
          {value.toLocaleString()}
        </p>
      )}
    </div>
  );
}

export default function PDFUpload() {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isDragActive, setIsDragActive] = useState(false);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [isLoadingFiles, setIsLoadingFiles] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [retryingFileId, setRetryingFileId] = useState<number | null>(null);
  const [deletingFileId, setDeletingFileId] = useState<number | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [page, setPage] = useState(1);

  const isMountedRef = useRef(false);
  const isUploadingRef = useRef(false);
  const requestIdRef = useRef(0);

  const activeRequestRef = useRef<Promise<void> | null>(null);
  const uploadControllerRef = useRef<AbortController | null>(null);
  const deletedFileIdsRef = useRef(new Set<number>());
  const mutationInProgressRef = useRef(false);

  const fetchUploadedFiles = useCallback(
    (silent = false, force = false): Promise<void> => {
      if (activeRequestRef.current && !force) {
        return activeRequestRef.current;
      }

      const requestId = ++requestIdRef.current;

      if (!silent) {
        setIsLoadingFiles(true);
      } else {
        setIsRefreshing(true);
      }

      const request = (async () => {
        try {
          const result = await getUploadedFiles();
          if (!isMountedRef.current || requestId !== requestIdRef.current) {
            return;
          }

          if (result.success) {
            const currentFiles: UploadedFile[] = result.files ?? [];
            setUploadedFiles(
              currentFiles.filter(
                (file) => !deletedFileIdsRef.current.has(file.id),
              ),
            );

            setListError(null);
          } else {
            setListError(result.message || "Unable to retrieve documents.");
          }
        } catch (error) {
          console.error("Error fetching documents:", error);
          if (isMountedRef.current && requestId === requestIdRef.current) {
            setListError("Unable to refresh documents.");
          }
        } finally {
          if (requestId === requestIdRef.current) {
            activeRequestRef.current = null;
            if (isMountedRef.current) {
              setIsLoadingFiles(false);
              setIsRefreshing(false);
            }
          }
        }
      })();

      activeRequestRef.current = request;
      return request;
    },
    [],
  );

  useEffect(() => {
    isMountedRef.current = true;
    void fetchUploadedFiles();
    return () => {
      isMountedRef.current = false;
      requestIdRef.current++;
      activeRequestRef.current = null;
      uploadControllerRef.current?.abort();
    };
  }, [fetchUploadedFiles]);

  const totalFiles = uploadedFiles.length;

  const activeFiles = uploadedFiles.filter((file) =>
    ACTIVE_STATUSES.includes(file.status),
  ).length;

  const completedFiles = uploadedFiles.filter(
    (file) => file.status === "completed",
  ).length;

  const failedFiles = uploadedFiles.filter(
    (file) => file.status === "failed",
  ).length;

  const totalChunks = uploadedFiles
    .filter((file) => file.status === "completed")
    .reduce((total, file) => total + file.chunkCount, 0);

  const usedStorageBytes = uploadedFiles.reduce(
    (total, file) => total + file.size,
    0,
  );

  const hasActiveFiles = activeFiles > 0;
  const isMutating = retryingFileId !== null || deletingFileId !== null;

  useEffect(() => {
    if (!hasActiveFiles && !isUploading) {
      return;
    }

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void fetchUploadedFiles(true);
      }
    }, POLLING_INTERVAL_MS);

    return () => {
      window.clearInterval(interval);
    };
  }, [hasActiveFiles, isUploading, fetchUploadedFiles]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void fetchUploadedFiles(true);
      }
    };

    const handleFocus = () => {
      void fetchUploadedFiles(true);
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("focus", handleFocus);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("focus", handleFocus);
    };
  }, [fetchUploadedFiles]);

  const handleFileUpload = async (file: File) => {
    if (isUploadingRef.current) {
      return;
    }

    setNotice(null);
    const validationError = validatePdfFile(file);
    if (validationError) {
      setNotice({
        type: "error",
        text: validationError,
      });

      return;
    }

    if (!isLoadingFiles && !listError) {
      if (
        usedStorageBytes + file.size >
        SECURITY_CONFIG.MAX_USER_STORAGE_BYTES
      ) {
        setNotice({
          type: "error",
          text: "This PDF exceeds your remaining document storage quota.",
        });

        return;
      }

      if (totalFiles >= SECURITY_CONFIG.MAX_FILES_PER_USER) {
        setNotice({
          type: "error",
          text: "You have reached your document limit. Remove a document before uploading another.",
        });
        return;
      }
    }

    const controller = new AbortController();

    uploadControllerRef.current = controller;
    isUploadingRef.current = true;

    setIsUploading(true);
    setSelectedFile(file);
    setUploadProgress(0);
    setIsDragActive(false);

    let initializedFileId: number | null = null;

    try {
      const result = await uploadPdf(file, {
        signal: controller.signal,
        onProgress: (progress) => {
          if (isMountedRef.current) {
            setUploadProgress(progress);
          }
        },

        onInitialized: (fileId) => {
          initializedFileId = fileId;
          if (isMountedRef.current) {
            setPage(1);
            void fetchUploadedFiles(true, true);
          }
        },
      });

      if (!isMountedRef.current) {
        return;
      }

      setNotice({
        type: "success",
        text:
          result.message ||
          "PDF uploaded successfully. Background processing has started.",
      });

      setPage(1);

      await fetchUploadedFiles(true, true);
    } catch (error) {
      const wasCancelled =
        controller.signal.aborted ||
        (error instanceof Error && error.name === "AbortError");

      if (!isMountedRef.current) {
        return;
      }

      if (wasCancelled) {
        setNotice({
          type: "error",
          text: initializedFileId
            ? "Upload interrupted. Check the document list for its current status."
            : "Upload interrupted.",
        });
      } else {
        setNotice({
          type: "error",
          text:
            error instanceof Error
              ? error.message
              : "Unable to upload the PDF.",
        });
      }

      await fetchUploadedFiles(true, true);
    } finally {
      isUploadingRef.current = false;

      if (uploadControllerRef.current === controller) {
        uploadControllerRef.current = null;
      }

      if (isMountedRef.current) {
        setIsUploading(false);
        setSelectedFile(null);
        setUploadProgress(0);
      }
    }
  };

  const handleCancelUpload = () => {
    uploadControllerRef.current?.abort();
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) {
      void handleFileUpload(file);
    }
  };

  const handleDragOver = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    if (!isUploadingRef.current) {
      setIsDragActive(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) {
      return;
    }

    setIsDragActive(false);
  };

  const handleDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setIsDragActive(false);
    if (isUploadingRef.current) {
      return;
    }

    const file = event.dataTransfer.files?.[0];
    if (file) {
      void handleFileUpload(file);
    }
  };

  const handleRetry = async (fileId: number) => {
    if (mutationInProgressRef.current) {
      return;
    }

    const targetFile = uploadedFiles.find((file) => file.id === fileId);
    if (
      !targetFile ||
      targetFile.status !== "failed" ||
      targetFile.dataPurgedAt
    ) {
      return;
    }

    mutationInProgressRef.current = true;

    setRetryingFileId(fileId);
    setNotice(null);

    try {
      const result = await retryUploadedFile(fileId);
      if (!isMountedRef.current) {
        return;
      }
      if (!result.success) {
        setNotice({
          type: "error",
          text: result.message || "Unable to retry the document.",
        });
        return;
      }

      requestIdRef.current++;
      activeRequestRef.current = null;

      setUploadedFiles((previous) =>
        previous.map((file) =>
          file.id === fileId
            ? {
                ...file,
                status: "queued",
                progress: file.chunksPrepared ? file.progress : 0,
                chunkCount: file.chunksPrepared ? file.chunkCount : 0,
                processedChunks: file.chunksPrepared ? file.processedChunks : 0,
                errorMessage: null,
                attemptCount: 0,
                nextRetryAt: null,
                processingStartedAt: null,
                processingCompletedAt: null,
              }
            : file,
        ),
      );

      setNotice({
        type: "success",
        text: result.message || "Document queued for processing again.",
      });

      await fetchUploadedFiles(true, true);
    } catch {
      if (isMountedRef.current) {
        setNotice({
          type: "error",
          text: "Unable to retry the document.",
        });
      }
    } finally {
      mutationInProgressRef.current = false;

      if (isMountedRef.current) {
        setRetryingFileId(null);
      }
    }
  };

  const handleDelete = async (fileId: number) => {
    if (mutationInProgressRef.current) {
      return;
    }

    mutationInProgressRef.current = true;

    setDeletingFileId(fileId);
    setNotice(null);

    try {
      const result = await deleteUploadedFile(fileId);
      if (!isMountedRef.current) {
        return;
      }

      if (!result.success) {
        setNotice({
          type: "error",
          text: result.message || "Unable to delete the document.",
        });
        return;
      }

      deletedFileIdsRef.current.add(fileId);

      requestIdRef.current++;
      activeRequestRef.current = null;

      setUploadedFiles((previous) =>
        previous.filter((file) => file.id !== fileId),
      );

      setNotice({
        type: "success",
        text: "Document removed successfully.",
      });

      await fetchUploadedFiles(true, true);
    } catch {
      if (isMountedRef.current) {
        setNotice({
          type: "error",
          text: "Unable to delete the document.",
        });
      }
    } finally {
      mutationInProgressRef.current = false;

      if (isMountedRef.current) {
        setDeletingFileId(null);
      }
    }
  };

  const totalPages = Math.max(1, Math.ceil(totalFiles / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const paginatedFiles = uploadedFiles.slice(
    startIndex,
    startIndex + PAGE_SIZE,
  );

  const firstVisibleFile = totalFiles === 0 ? 0 : startIndex + 1;
  const lastVisibleFile = Math.min(startIndex + PAGE_SIZE, totalFiles);

  return (
    <main className="flex flex-1 flex-col">
      <div className="container mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div>
          <h1 className="font-display text-4xl font-normal tracking-tight sm:text-5xl">
            Your documents
            <span className="text-primary">.</span>
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-muted-foreground">
            Manage your PDFs, monitor processing progress and prepare documents
            for conversation.
          </p>
        </div>

        <section
          aria-label="Document statistics"
          className="overflow-hidden rounded-lg border border-border bg-card"
        >
          <div className="grid grid-cols-2 gap-px bg-border lg:grid-cols-4">
            <SummaryCard
              label="Documents"
              value={totalFiles}
              isLoading={isLoadingFiles}
            />

            <SummaryCard
              label="Active jobs"
              value={activeFiles}
              className="text-warning"
              isLoading={isLoadingFiles}
            />

            <SummaryCard
              label="Ready"
              value={completedFiles}
              className="text-success"
              isLoading={isLoadingFiles}
            />

            <SummaryCard
              label="Failed"
              value={failedFiles}
              className="text-destructive"
              isLoading={isLoadingFiles}
            />
          </div>

          {isLoadingFiles ? (
            <div className="space-y-3 border-t border-border p-4 sm:p-5">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-2 w-full" />
              <Skeleton className="h-3 w-32" />
            </div>
          ) : (
            !listError && (
              <div className="border-t border-border p-4 sm:p-5">
                <StorageUsage
                  usedBytes={usedStorageBytes}
                  maxBytes={SECURITY_CONFIG.MAX_USER_STORAGE_BYTES}
                  fileCount={totalFiles}
                  maxFiles={SECURITY_CONFIG.MAX_FILES_PER_USER}
                />
              </div>
            )
          )}
        </section>

        <Panel
          title="Upload document"
          meta={<span className="text-xs text-muted-foreground">PDF only</span>}
        >
          <div className="space-y-4 p-4 sm:p-5">
            <div className="relative">
              <Input
                id="pdf-upload"
                type="file"
                accept=".pdf,application/pdf"
                onChange={handleInputChange}
                disabled={isUploading}
                className="peer sr-only"
              />

              <Label
                htmlFor="pdf-upload"
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={cn(
                  "flex cursor-pointer flex-col items-center justify-center gap-4 rounded-lg border border-dashed px-6 py-10 text-center transition-colors",
                  "peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-ring",
                  isDragActive
                    ? "border-primary bg-primary/5"
                    : "border-input bg-background hover:border-muted-foreground hover:bg-accent/30",
                  isUploading && "pointer-events-none opacity-50",
                )}
              >
                <div className="flex size-12 items-center justify-center rounded-lg border border-border bg-secondary">
                  <CloudUpload
                    aria-hidden="true"
                    className="size-6 text-primary"
                    strokeWidth={1.5}
                  />
                </div>

                <div className="space-y-2">
                  <p className="text-base font-medium">
                    {isDragActive
                      ? "Drop your PDF here"
                      : "Choose a file or drag it here"}
                  </p>
                  <p className="text-sm font-normal text-muted-foreground">
                    PDF files up to {MAX_FILE_SIZE_MB} MB
                  </p>
                </div>

                <span className="inline-flex h-9 items-center justify-center rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground">
                  Browse files
                </span>
                <p className="text-xs font-normal text-muted-foreground">
                  Processing continues after the upload is complete.
                </p>
              </Label>
            </div>

            {isUploading && selectedFile && (
              <div className="space-y-4 rounded-lg border border-border bg-background p-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex size-10 shrink-0 items-center justify-center rounded-md border border-border bg-secondary">
                      <FileText
                        aria-hidden="true"
                        className="size-5 text-muted-foreground"
                      />
                    </div>

                    <div className="min-w-0 space-y-1">
                      <p
                        title={selectedFile.name}
                        className="truncate text-sm font-medium"
                      >
                        {selectedFile.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {formatSize(selectedFile.size)}
                      </p>
                    </div>
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={handleCancelUpload}
                    aria-label="Cancel upload"
                    title="Cancel upload"
                  >
                    <X className="size-4" />
                  </Button>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <p
                      role="status"
                      className="flex items-center gap-2 text-xs text-muted-foreground"
                    >
                      <Loader2
                        aria-hidden="true"
                        className="size-3.5 animate-spin"
                      />
                      {uploadProgress >= 99
                        ? "Finalizing upload..."
                        : "Uploading document..."}
                    </p>
                    <span className="font-mono text-xs tabular-nums">
                      {Math.round(uploadProgress)}%
                    </span>
                  </div>

                  <Progress
                    value={uploadProgress}
                    aria-label="PDF upload progress"
                    className="h-1.5"
                  />
                </div>

                <p className="text-xs leading-relaxed text-muted-foreground">
                  Keep this page open until the upload finishes. Background
                  processing can continue after that.
                </p>
              </div>
            )}

            {notice && (
              <Alert
                variant={notice.type === "error" ? "destructive" : "default"}
                className={cn(
                  "relative pr-12",
                  notice.type === "success" && "border-success/30 bg-success/5",
                )}
              >
                <AlertTitle
                  className={cn(
                    "font-sans text-sm font-medium",
                    notice.type === "success" && "text-success",
                  )}
                >
                  {notice.type === "success"
                    ? "Success"
                    : "Unable to complete request"}
                </AlertTitle>

                <AlertDescription>{notice.text}</AlertDescription>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-2 top-2 size-7"
                  aria-label="Dismiss notification"
                  onClick={() => setNotice(null)}
                >
                  <X className="size-3.5" />
                </Button>
              </Alert>
            )}
          </div>
        </Panel>

        <Panel
          title="My documents"
          meta={
            <div className="flex flex-wrap items-center gap-3">
              {hasActiveFiles && (
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-success"
                  />
                  <span className="hidden sm:inline">Auto-refresh enabled</span>
                  <span className="sm:hidden">Live updates</span>
                </div>
              )}

              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isLoadingFiles || isRefreshing}
                onClick={() => void fetchUploadedFiles(true)}
              >
                <RefreshCw
                  aria-hidden="true"
                  className={cn("size-3.5", isRefreshing && "animate-spin")}
                />
                Refresh
              </Button>
            </div>
          }
          footer={
            !isLoadingFiles &&
            totalFiles > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-4 sm:px-5">
                <p className="text-xs text-muted-foreground">
                  Showing {firstVisibleFile}–{lastVisibleFile} of {totalFiles}{" "}
                  documents
                </p>
                <p className="text-xs text-muted-foreground">
                  {totalChunks.toLocaleString()} indexed passages
                </p>
              </div>
            )
          }
        >
          {listError && (
            <div className="p-4 sm:p-5">
              <Alert variant="destructive">
                <AlertTitle className="font-sans">
                  Unable to load documents
                </AlertTitle>

                <AlertDescription>{listError}</AlertDescription>
              </Alert>
            </div>
          )}

          {isLoadingFiles ? (
            <div className="divide-y divide-border">
              {Array.from({ length: PAGE_SIZE }, (_, index) => (
                <div
                  key={index}
                  className="flex items-center gap-4 px-4 py-5 sm:px-5"
                >
                  <Skeleton className="size-8 shrink-0 rounded-md" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-3/4 max-w-48" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                  <Skeleton className="h-6 w-20" />
                  <Skeleton className="size-8 rounded-md" />
                </div>
              ))}
            </div>
          ) : totalFiles === 0 ? (
            !listError && (
              <div className="flex flex-col items-center justify-center gap-4 px-6 py-16 text-center">
                <div className="flex size-12 items-center justify-center rounded-lg border border-border bg-secondary">
                  <FileText
                    aria-hidden="true"
                    className="size-6 text-muted-foreground"
                    strokeWidth={1.5}
                  />
                </div>

                <div className="space-y-2">
                  <h3 className="font-sans text-base font-medium">
                    No documents yet
                  </h3>
                  <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">
                    Upload your first PDF to start building your document
                    library.
                  </p>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  disabled={isUploading}
                  onClick={() => document.getElementById("pdf-upload")?.click()}
                >
                  <CloudUpload className="size-4" />
                  Upload PDF
                </Button>
              </div>
            )
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="px-4 sm:px-5">File name</TableHead>
                      <TableHead>Size</TableHead>
                      <TableHead className="text-right">Chunks</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="hidden lg:table-cell">
                        Uploaded
                      </TableHead>
                      <TableHead className="px-4 text-right sm:px-5">
                        Actions
                      </TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {paginatedFiles.map((file) => (
                      <TableRow
                        key={file.id}
                        className="transition-colors hover:bg-accent/40"
                      >
                        <TableCell className="px-4 py-4 sm:px-5">
                          <div className="flex items-center gap-3">
                            <FileText
                              aria-hidden="true"
                              className="size-4 shrink-0 text-muted-foreground"
                            />
                            <span
                              title={file.name}
                              className="block max-w-40 truncate font-medium sm:max-w-[220px]"
                            >
                              {file.name}
                            </span>
                          </div>
                        </TableCell>

                        <TableCell className="whitespace-nowrap text-sm text-muted-foreground">
                          {file.formattedSize}
                        </TableCell>

                        <TableCell className="text-right font-mono text-xs tabular-nums">
                          {file.status === "completed"
                            ? file.chunkCount.toLocaleString()
                            : file.chunkCount > 0
                              ? `${file.processedChunks}/${file.chunkCount}`
                              : "N/A"}
                        </TableCell>

                        <TableCell className="min-w-40">
                          <FileStatusBadge
                            status={file.status}
                            progress={file.progress}
                            processedChunks={file.processedChunks}
                            chunkCount={file.chunkCount}
                            errorMessage={file.errorMessage}
                            attemptCount={file.attemptCount}
                            maxAttempts={file.maxAttempts}
                            nextRetryAt={file.nextRetryAt}
                          />

                          {file.status === "failed" && file.dataPurgedAt && (
                            <p className="mt-2 max-w-48 text-xs leading-relaxed text-muted-foreground">
                              Processing data expired. Upload the PDF again.
                            </p>
                          )}
                        </TableCell>

                        <TableCell className="hidden whitespace-nowrap text-xs text-muted-foreground lg:table-cell">
                          {formatDate(file.createdAt)}
                        </TableCell>

                        <TableCell className="px-4 text-right sm:px-5">
                          <div className="flex items-center justify-end gap-1">
                            {file.status === "failed" && !file.dataPurgedAt && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                disabled={isMutating}
                                onClick={() => void handleRetry(file.id)}
                                title="Retry processing"
                                aria-label={`Retry ${file.name}`}
                                className="text-muted-foreground hover:text-foreground"
                              >
                                {retryingFileId === file.id ? (
                                  <Loader2 className="size-4 animate-spin" />
                                ) : (
                                  <RefreshCw className="size-4" />
                                )}
                              </Button>
                            )}

                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  disabled={
                                    isMutating ||
                                    (isUploading && file.status === "uploading")
                                  }
                                  title="Delete document"
                                  aria-label={`Delete ${file.name}`}
                                  className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                                >
                                  {deletingFileId === file.id ? (
                                    <Loader2 className="size-4 animate-spin" />
                                  ) : (
                                    <Trash2 className="size-4" />
                                  )}
                                </Button>
                              </AlertDialogTrigger>

                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>
                                    Delete document?
                                  </AlertDialogTitle>

                                  <AlertDialogDescription>
                                    <span className="font-medium text-foreground">
                                      {file.name}
                                    </span>{" "}
                                    will be removed from your library and
                                    excluded from future document searches.
                                    Retained data will be removed according to
                                    the data retention policy.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>

                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>

                                  <AlertDialogAction
                                    disabled={isMutating}
                                    onClick={() => void handleDelete(file.id)}
                                    className="bg-destructive text-destructive-foreground hover:bg-destructive/85"
                                  >
                                    Delete document
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              {totalPages > 1 && (
                <div className="border-t border-border px-4 py-3 sm:px-5">
                  <Pagination>
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious
                          href="#"
                          aria-disabled={currentPage === 1}
                          tabIndex={currentPage === 1 ? -1 : 0}
                          className={cn(
                            currentPage === 1 &&
                              "pointer-events-none opacity-50",
                          )}
                          onClick={(event) => {
                            event.preventDefault();

                            if (currentPage > 1) {
                              setPage(currentPage - 1);
                            }
                          }}
                        />
                      </PaginationItem>

                      {getPageItems(currentPage, totalPages).map((item) =>
                        typeof item === "number" ? (
                          <PaginationItem key={item}>
                            <PaginationLink
                              href="#"
                              isActive={item === currentPage}
                              onClick={(event) => {
                                event.preventDefault();
                                setPage(item);
                              }}
                            >
                              {item}
                            </PaginationLink>
                          </PaginationItem>
                        ) : (
                          <PaginationItem key={item}>
                            <PaginationEllipsis />
                          </PaginationItem>
                        ),
                      )}

                      <PaginationItem>
                        <PaginationNext
                          href="#"
                          aria-disabled={currentPage === totalPages}
                          tabIndex={currentPage === totalPages ? -1 : 0}
                          className={cn(
                            currentPage === totalPages &&
                              "pointer-events-none opacity-50",
                          )}
                          onClick={(event) => {
                            event.preventDefault();

                            if (currentPage < totalPages) {
                              setPage(currentPage + 1);
                            }
                          }}
                        />
                      </PaginationItem>
                    </PaginationContent>
                  </Pagination>
                </div>
              )}
            </>
          )}
        </Panel>
      </div>
    </main>
  );
}
