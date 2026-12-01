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

import { uploadPdf } from "@/lib/upload-client";

import { validatePdfFile } from "@/lib/upload-config";

import { cn } from "@/lib/utils";

import {
  deleteUploadedFile,
  getUploadedFiles,
  retryUploadedFile,
} from "./actions";
import { StorageUsage } from "@/lib/storage-usage";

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
};

type Notice = {
  type: "error" | "success";

  text: string;
};

type PageItem = number | "start-ellipsis" | "end-ellipsis";

const PAGE_SIZE = 5;

const POLLING_INTERVAL_MS = 3000;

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
    <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
      <header className="flex items-center justify-between gap-3 border-b bg-muted/40 px-4 py-3 sm:px-5">
        <h2 className="text-sm font-medium">{title}</h2>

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
}: {
  label: string;

  value: number;

  className?: string;
}) {
  return (
    <div className="rounded-xl border bg-card p-4 shadow-sm">
      <p className="text-xs text-muted-foreground sm:text-sm">{label}</p>

      <p className={cn("mt-2 text-2xl font-semibold tabular-nums", className)}>
        {value.toLocaleString()}
      </p>
    </div>
  );
}

export default function PDFUpload() {
  // Upload state.
  const [isUploading, setIsUploading] = useState(false);

  const [uploadProgress, setUploadProgress] = useState(0);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [isDragActive, setIsDragActive] = useState(false);

  // Document state.
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);

  const [isLoadingFiles, setIsLoadingFiles] = useState(true);

  const [isRefreshing, setIsRefreshing] = useState(false);

  const [listError, setListError] = useState<string | null>(null);

  const [retryingFileId, setRetryingFileId] = useState<number | null>(null);

  const [deletingFileId, setDeletingFileId] = useState<number | null>(null);

  // UI state.
  const [notice, setNotice] = useState<Notice | null>(null);

  const [page, setPage] = useState(1);

  // Lifecycle and request refs.
  const isMountedRef = useRef(false);

  const isUploadingRef = useRef(false);

  const requestIdRef = useRef(0);

  const activeRequestRef = useRef<Promise<void> | null>(null);

  const uploadControllerRef = useRef<AbortController | null>(null);

  const deletedFileIdsRef = useRef(new Set<number>());

  /**
   * Fetch the current user's documents.
   *
   * Silent refreshes do not display table skeletons.
   * Request IDs prevent older responses from
   * overwriting newer document state.
   */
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
            const currentFiles = (result.files ?? []) as UploadedFile[];

            setUploadedFiles(
              currentFiles.filter(
                (file) => !deletedFileIdsRef.current.has(file.id),
              ),
            );

            setListError(null);
          } else {
            setListError(result.message || "Unable to retrieve documents.");

            if (!silent) {
              setNotice({
                type: "error",

                text: result.message || "Unable to retrieve documents.",
              });
            }
          }
        } catch (error) {
          console.error("Error fetching documents:", error);

          if (isMountedRef.current && requestId === requestIdRef.current) {
            setListError("Unable to refresh documents.");

            if (!silent) {
              setNotice({
                type: "error",

                text: "Unable to retrieve documents.",
              });
            }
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

  /**
   * Initial document fetch.
   */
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

  /**
   * Derived document statistics.
   */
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

  /**
   * Poll active jobs every three seconds.
   *
   * Stop polling when all documents are finished.
   * Pause polling while the browser tab is hidden.
   */
  useEffect(() => {
    if (!hasActiveFiles && !isUploading) {
      return;
    }

    const interval = window.setInterval(
      () => {
        if (document.visibilityState === "visible") {
          void fetchUploadedFiles(true);
        }
      },

      POLLING_INTERVAL_MS,
    );

    return () => {
      window.clearInterval(interval);
    };
  }, [hasActiveFiles, isUploading, fetchUploadedFiles]);

  /**
   * Refresh when returning to the browser tab.
   */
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

  /**
   * Upload a new PDF.
   */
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

    // Client-side quota checks are for UX only.
    // The backend performs authoritative validation.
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

          text: `You can upload a maximum of ${SECURITY_CONFIG.MAX_FILES_PER_USER} documents.`,
        });

        return;
      }

      if (activeFiles >= SECURITY_CONFIG.MAX_ACTIVE_JOBS_PER_USER) {
        setNotice({
          type: "error",

          text: "You have reached the active document limit. Wait for an existing document to finish.",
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
            ? "Upload cancelled. You can delete the incomplete document from your document list."
            : "Upload cancelled.",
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

  /**
   * Retry a failed document.
   */
  const handleRetry = async (fileId: number) => {
    if (retryingFileId !== null || deletingFileId !== null) {
      return;
    }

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

      setUploadedFiles((previous) =>
        previous.map((file) =>
          file.id === fileId
            ? {
                ...file,

                status: "queued",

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
      if (isMountedRef.current) {
        setRetryingFileId(null);
      }
    }
  };

  /**
   * Soft-delete a document.
   */
  const handleDelete = async (fileId: number) => {
    if (deletingFileId !== null || retryingFileId !== null) {
      return;
    }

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

      // Remove the deleted document immediately.
      setUploadedFiles((previous) =>
        previous.filter((file) => file.id !== fileId),
      );

      setNotice({
        type: "success",

        text: "Document deleted successfully.",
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
      if (isMountedRef.current) {
        setDeletingFileId(null);
      }
    }
  };

  /**
   * Pagination.
   */
  const totalPages = Math.max(
    1,

    Math.ceil(totalFiles / PAGE_SIZE),
  );

  const currentPage = Math.min(page, totalPages);

  const paginatedFiles = uploadedFiles.slice(
    (currentPage - 1) * PAGE_SIZE,

    currentPage * PAGE_SIZE,
  );

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages);
    }
  }, [page, totalPages]);

  return (
    <div className="container mx-auto px-4 py-10 sm:px-6 md:py-14 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-8">
        {/* Page header */}
        <div>
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
            Upload documents
          </h1>

          <p className="mt-3 max-w-2xl text-base text-muted-foreground md:text-lg">
            Upload PDFs and make them searchable in your private AI chat
            workspace.
          </p>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <SummaryCard label="Total documents" value={totalFiles} />

          <SummaryCard
            label="Active jobs"
            value={activeFiles}
            className="text-amber-600 dark:text-amber-400"
          />

          <SummaryCard
            label="Successful"
            value={completedFiles}
            className="text-green-600 dark:text-green-400"
          />

          <SummaryCard
            label="Failed"
            value={failedFiles}
            className="text-destructive"
          />
        </div>

        {/* Storage quota */}
        {!isLoadingFiles && !listError && (
          <StorageUsage
            usedBytes={usedStorageBytes}
            maxBytes={SECURITY_CONFIG.MAX_USER_STORAGE_BYTES}
            fileCount={totalFiles}
            maxFiles={SECURITY_CONFIG.MAX_FILES_PER_USER}
          />
        )}

        {/* Upload panel */}
        <Panel
          title="Upload a PDF"
          meta={
            <span className="font-mono text-xs text-muted-foreground">
              PDF, up to 500 MB
            </span>
          }
        >
          <div className="space-y-4 p-4 sm:p-5">
            {/* Drag and drop area */}
            <Label
              htmlFor="pdf-upload"
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={cn(
                "flex cursor-pointer flex-col items-center justify-center gap-4 rounded-lg border border-dashed px-6 py-12 text-center transition-colors md:py-16",

                isDragActive
                  ? "border-primary bg-primary/5"
                  : "border-border bg-muted/30 hover:border-primary/50 hover:bg-muted/50",

                isUploading && "pointer-events-none opacity-50",
              )}
            >
              <div className="rounded-full border bg-background p-4">
                <CloudUpload className="size-8 text-muted-foreground" />
              </div>

              <div className="space-y-2">
                <p className="text-base font-medium md:text-lg">
                  {isDragActive
                    ? "Drop your PDF here"
                    : "Choose a file or drag it here"}
                </p>

                <p className="text-sm font-normal text-muted-foreground">
                  Upload PDF documents up to 500 MB.
                </p>

                <p className="text-xs font-normal text-muted-foreground">
                  Documents are processed in the background.
                </p>
              </div>

              <span className="inline-flex h-9 items-center rounded-md border bg-background px-4 text-sm font-medium shadow-xs">
                Browse files
              </span>
            </Label>

            <Input
              id="pdf-upload"
              type="file"
              accept=".pdf,application/pdf"
              onChange={handleInputChange}
              disabled={isUploading}
              className="sr-only"
            />

            {/* Upload progress */}
            {isUploading && selectedFile && (
              <div
                role="status"
                className="space-y-4 rounded-lg border bg-muted/30 p-4"
              >
                <div className="flex items-center gap-3">
                  <div className="rounded-md border bg-background p-2">
                    <FileText className="size-5 text-muted-foreground" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {selectedFile.name}
                    </p>

                    <p className="text-xs text-muted-foreground">
                      {formatSize(selectedFile.size)}
                    </p>
                  </div>

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={handleCancelUpload}
                    aria-label="Cancel PDF upload"
                    title="Cancel upload"
                  >
                    <X className="size-4" />
                  </Button>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-muted-foreground">
                      <Loader2 className="size-3.5 animate-spin" />

                      {uploadProgress >= 99
                        ? "Finalizing upload..."
                        : "Uploading PDF..."}
                    </span>

                    <span className="font-mono tabular-nums">
                      {uploadProgress}%
                    </span>
                  </div>

                  <Progress
                    value={uploadProgress}
                    aria-label="PDF upload progress"
                    className="h-2"
                  />

                  <p className="text-xs text-muted-foreground">
                    Approximately{" "}
                    {formatSize(selectedFile.size * (uploadProgress / 100))} of{" "}
                    {formatSize(selectedFile.size)}
                  </p>
                </div>

                <p className="text-xs text-muted-foreground">
                  Keep this page open until the upload finishes. Once queued,
                  you can navigate away while the document is processed in the
                  background.
                </p>
              </div>
            )}

            {/* Success and error messages */}
            {notice && (
              <Alert
                role={notice.type === "error" ? "alert" : "status"}
                variant={notice.type === "error" ? "destructive" : "default"}
                className={cn(
                  notice.type === "success" &&
                    "border-green-500/30 bg-green-500/5",
                )}
              >
                <AlertTitle>
                  {notice.type === "error" ? "Error" : "Success"}
                </AlertTitle>

                <AlertDescription>{notice.text}</AlertDescription>
              </Alert>
            )}
          </div>
        </Panel>

        {/* Uploaded documents */}
        <Panel
          title="My documents"
          meta={
            <div className="flex items-center gap-3">
              {!isLoadingFiles && (
                <span className="hidden font-mono text-xs text-muted-foreground sm:inline">
                  {totalFiles} {totalFiles === 1 ? "file" : "files"}
                </span>
              )}

              <Button
                variant="outline"
                size="sm"
                disabled={isRefreshing || isLoadingFiles}
                onClick={() => void fetchUploadedFiles(true, true)}
              >
                <RefreshCw
                  className={cn(
                    "mr-2 size-3.5",

                    isRefreshing && "animate-spin",
                  )}
                />

                {isRefreshing ? "Refreshing" : "Refresh"}
              </Button>
            </div>
          }
          footer={
            totalFiles > 0 ? (
              <footer className="flex flex-wrap items-center justify-between gap-2 border-t bg-muted/40 px-4 py-3 text-xs text-muted-foreground sm:px-5">
                <span>
                  Total searchable chunks:{" "}
                  <span className="font-mono text-foreground">
                    {totalChunks.toLocaleString()}
                  </span>
                </span>

                {hasActiveFiles && (
                  <span className="flex items-center gap-2">
                    <span className="size-2 animate-pulse rounded-full bg-green-500" />
                    Auto-refresh enabled
                  </span>
                )}
              </footer>
            ) : null
          }
        >
          {/* Document refresh errors */}
          {listError && (
            <div className="p-4">
              <Alert variant="destructive">
                <AlertTitle>Unable to refresh documents</AlertTitle>

                <AlertDescription>{listError}</AlertDescription>
              </Alert>
            </div>
          )}

          {/* Initial loading */}
          {isLoadingFiles ? (
            <div className="space-y-3 p-4 sm:p-5">
              {Array.from({ length: 5 }, (_, index) => (
                <Skeleton key={index} className="h-12 w-full" />
              ))}
            </div>
          ) : totalFiles === 0 ? (
            listError ? null : (
              <div className="flex flex-col items-center px-6 py-14 text-center">
                <div className="mb-4 rounded-full border bg-muted/30 p-4">
                  <FileText className="size-7 text-muted-foreground" />
                </div>

                <h3 className="font-medium">No documents yet</h3>

                <p className="mt-1 text-sm text-muted-foreground">
                  Upload your first PDF to start asking questions.
                </p>
              </div>
            )
          ) : (
            <>
              {/* Documents table */}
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
                      <TableRow key={file.id}>
                        {/* File name */}
                        <TableCell className="px-4 sm:px-5">
                          <div className="flex items-center gap-3">
                            <FileText className="size-4 shrink-0 text-muted-foreground" />

                            <span
                              title={file.name}
                              className="block max-w-40 truncate font-medium sm:max-w-[220px]"
                            >
                              {file.name}
                            </span>
                          </div>
                        </TableCell>

                        {/* File size */}
                        <TableCell className="whitespace-nowrap text-muted-foreground">
                          {file.formattedSize}
                        </TableCell>

                        {/* Chunks */}
                        <TableCell className="text-right font-mono text-sm tabular-nums">
                          {file.status === "completed"
                            ? file.chunkCount.toLocaleString()
                            : file.chunkCount > 0
                              ? `${file.processedChunks}/${file.chunkCount}`
                              : "—"}
                        </TableCell>

                        {/* Processing status */}
                        <TableCell className="min-w-[150px]">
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
                        </TableCell>

                        {/* Uploaded date */}
                        <TableCell className="hidden whitespace-nowrap text-xs text-muted-foreground lg:table-cell">
                          {formatDate(file.createdAt)}
                        </TableCell>

                        {/* Document actions */}
                        <TableCell className="px-4 text-right sm:px-5">
                          <div className="flex items-center justify-end gap-1">
                            {/* Retry failed document */}
                            {file.status === "failed" && (
                              <Button
                                variant="ghost"
                                size="icon"
                                disabled={
                                  retryingFileId !== null ||
                                  deletingFileId !== null
                                }
                                onClick={() => void handleRetry(file.id)}
                                title="Retry processing"
                                aria-label={`Retry ${file.name}`}
                              >
                                {retryingFileId === file.id ? (
                                  <Loader2 className="size-4 animate-spin" />
                                ) : (
                                  <RefreshCw className="size-4" />
                                )}
                              </Button>
                            )}

                            {/* Delete confirmation */}
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  disabled={
                                    deletingFileId !== null ||
                                    retryingFileId !== null ||
                                    (isUploading && file.status === "uploading")
                                  }
                                  title="Delete document"
                                  aria-label={`Delete ${file.name}`}
                                  className="text-muted-foreground hover:text-destructive"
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
                                    <span className="font-medium">
                                      {file.name}
                                    </span>{" "}
                                    will be removed from your document list and
                                    excluded from future chatbot retrieval.
                                    Background cleanup will handle retained
                                    document data.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>

                                <AlertDialogFooter>
                                  <AlertDialogCancel>Cancel</AlertDialogCancel>

                                  <AlertDialogAction
                                    onClick={() => void handleDelete(file.id)}
                                    className="bg-destructive text-white hover:bg-destructive/90"
                                  >
                                    Delete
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

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="border-t px-4 py-3 sm:px-5">
                  <Pagination>
                    <PaginationContent>
                      <PaginationItem>
                        <PaginationPrevious
                          href="#"
                          aria-disabled={currentPage === 1}
                          className={cn(
                            currentPage === 1 &&
                              "pointer-events-none opacity-50",
                          )}
                          onClick={(event) => {
                            event.preventDefault();

                            setPage((previous) => Math.max(1, previous - 1));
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
                          className={cn(
                            currentPage === totalPages &&
                              "pointer-events-none opacity-50",
                          )}
                          onClick={(event) => {
                            event.preventDefault();

                            setPage((previous) =>
                              Math.min(totalPages, previous + 1),
                            );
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
    </div>
  );
}
