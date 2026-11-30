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
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";

import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import type { FileStatus } from "@/lib/db-schema";
import { uploadPdf } from "@/lib/upload-client";
import { validatePdfFile } from "@/lib/upload-config";
import { cn } from "@/lib/utils";

import {
  deleteUploadedFile,
  getUploadedFiles,
  retryUploadedFile,
} from "./actions";

// Types

type UploadedFile = {
  id: number;
  name: string;
  type: string;
  size: number;
  formattedSize: string;
  chunksPrepared: boolean;
  dataPurgedAt: Date | null;
  chunkCount: number;
  processedChunks: number;
  status: FileStatus;
  progress: number;
  errorMessage: string | null;
  createdAt: Date;
  updatedAt: Date;
  processingStartedAt: Date | null;
  processingCompletedAt: Date | null;
  attemptCount: number;
  maxAttempts: number;
  nextRetryAt: Date | null;
};

type Notice = {
  type: "error" | "success";
  text: string;
};

type PageItem = number | "start-ellipsis" | "end-ellipsis";

// Constants

const PAGE_SIZE = 5;
const POLLING_INTERVAL_MS = 3000;

const ACTIVE_STATUSES: FileStatus[] = ["uploading", "queued", "processing"];

// Utility functions

const getPageItems = (current: number, total: number): PageItem[] => {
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
};

const formatDate = (date: Date) =>
  new Date(date).toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

const formatSize = (bytes: number) =>
  `${(bytes / (1024 * 1024)).toFixed(2)} MB`;

// Shared panel component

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
      <header className="flex items-center justify-between gap-3 border-b bg-muted/40 px-4 py-2.5 sm:px-5">
        <h2 className="text-sm font-medium">{title}</h2>

        {meta}
      </header>

      {children}

      {footer}
    </section>
  );
}

// Main component

export default function PDFUpload() {
  // Upload states

  const [isLoading, setIsLoading] = useState(false);

  const [uploadProgress, setUploadProgress] = useState(0);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [isDragActive, setIsDragActive] = useState(false);

  // Document states

  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);

  const [isLoadingFiles, setIsLoadingFiles] = useState(true);

  const [isRefreshing, setIsRefreshing] = useState(false);

  const [retryingFileId, setRetryingFileId] = useState<number | null>(null);

  const [deletingFileId, setDeletingFileId] = useState<number | null>(null);

  // UI states

  const [notice, setNotice] = useState<Notice | null>(null);

  const [page, setPage] = useState(1);

  // Refs

  const isMountedRef = useRef(false);

  const isUploadingRef = useRef(false);

  const requestIdRef = useRef(0);

  const activeRequestRef = useRef<Promise<void> | null>(null);

  const deletedFileIdsRef = useRef<Set<number>>(new Set());

  // Fetch uploaded documents

  const fetchUploadedFiles = useCallback(
    async (silent = false, force = false) => {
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
            const activeFiles = (result.files ?? []).filter(
              (file) => !deletedFileIdsRef.current.has(file.id),
            );

            setUploadedFiles(activeFiles);
          } else if (!silent) {
            setNotice({
              type: "error",
              text: "Failed to fetch uploaded documents.",
            });
          }
        } catch (error) {
          console.error("Fetch uploaded files error:", error);

          if (
            !silent &&
            isMountedRef.current &&
            requestId === requestIdRef.current
          ) {
            setNotice({
              type: "error",
              text: "Failed to fetch uploaded documents.",
            });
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

  // Initial fetch

  useEffect(() => {
    isMountedRef.current = true;

    void fetchUploadedFiles();

    return () => {
      isMountedRef.current = false;
    };
  }, [fetchUploadedFiles]);

  // Derived document states

  const hasActiveFiles = uploadedFiles.some((file) =>
    ACTIVE_STATUSES.includes(file.status),
  );

  const totalFiles = uploadedFiles.length;

  const processingFiles = uploadedFiles.filter((file) =>
    ACTIVE_STATUSES.includes(file.status),
  ).length;

  const successfulFiles = uploadedFiles.filter(
    (file) => file.status === "completed",
  ).length;

  const failedFiles = uploadedFiles.filter(
    (file) => file.status === "failed",
  ).length;

  const totalChunks = uploadedFiles
    .filter((file) => file.status === "completed")
    .reduce((total, file) => total + file.chunkCount, 0);

  // Automatic polling

  useEffect(() => {
    if (!hasActiveFiles && !isLoading) {
      return;
    }

    const intervalId = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void fetchUploadedFiles(true);
      }
    }, POLLING_INTERVAL_MS);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [hasActiveFiles, isLoading, fetchUploadedFiles]);

  // Refresh when the browser tab becomes active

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

  // Handle PDF upload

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

    isUploadingRef.current = true;

    setIsLoading(true);
    setSelectedFile(file);
    setUploadProgress(0);

    try {
      const result = await uploadPdf(file, {
        onProgress: (progress) => {
          if (isMountedRef.current) {
            setUploadProgress(progress);
          }
        },

        onInitialized: () => {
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
          "PDF uploaded successfully and queued for background processing.",
      });

      setPage(1);

      await fetchUploadedFiles(true, true);
    } catch (error) {
      console.error("PDF upload error:", error);

      if (isMountedRef.current) {
        setNotice({
          type: "error",
          text:
            error instanceof Error ? error.message : "Failed to upload PDF.",
        });

        await fetchUploadedFiles(true, true);
      }
    } finally {
      isUploadingRef.current = false;

      if (isMountedRef.current) {
        setIsLoading(false);
        setSelectedFile(null);
      }
    }
  };

  // File input

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (file) {
      void handleFileUpload(file);
    }

    // Allow selecting the same file again.
    event.target.value = "";
  };

  // Drag and drop handlers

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

  // Retry failed document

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
          text: result.message || "Failed to retry PDF processing.",
        });

        return;
      }

      setUploadedFiles((previousFiles) =>
        previousFiles.map((file) =>
          file.id === fileId
            ? {
                ...file,

                status: "queued",

                progress: file.chunksPrepared ? file.progress : 0,

                chunkCount: file.chunksPrepared ? file.chunkCount : 0,

                processedChunks: file.chunksPrepared ? file.processedChunks : 0,

                attemptCount: 0,

                nextRetryAt: null,

                errorMessage: null,

                processingStartedAt: null,

                processingCompletedAt: null,
              }
            : file,
        ),
      );

      setNotice({
        type: "success",
        text: result.message || "PDF queued for processing again.",
      });

      await fetchUploadedFiles(true, true);
    } catch (error) {
      console.error("Retry PDF error:", error);

      if (isMountedRef.current) {
        setNotice({
          type: "error",
          text: "Failed to retry PDF processing.",
        });
      }
    } finally {
      if (isMountedRef.current) {
        setRetryingFileId(null);
      }
    }
  };

  // Delete uploaded document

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
          text: "Failed to delete the document.",
        });

        return;
      }

      // Prevent an older polling response from
      // restoring the deleted document.

      deletedFileIdsRef.current.add(fileId);

      // Immediately remove the file from the UI.

      setUploadedFiles((previousFiles) =>
        previousFiles.filter((file) => file.id !== fileId),
      );

      setNotice({
        type: "success",
        text: "File deleted successfully.",
      });

      await fetchUploadedFiles(true, true);
    } catch (error) {
      console.error("Delete PDF error:", error);

      if (isMountedRef.current) {
        setNotice({
          type: "error",
          text: "An error occurred while deleting the file.",
        });
      }
    } finally {
      if (isMountedRef.current) {
        setDeletingFileId(null);
      }
    }
  };

  // Pagination

  const totalPages = Math.max(1, Math.ceil(uploadedFiles.length / PAGE_SIZE));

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

  // Summary statistics

  const statistics = [
    {
      label: "Total documents",
      value: totalFiles,
      className: "text-foreground",
    },
    {
      label: "In progress",
      value: processingFiles,
      className: "text-amber-600 dark:text-amber-400",
    },
    {
      label: "Successful",
      value: successfulFiles,
      className: "text-emerald-600 dark:text-emerald-400",
    },
    {
      label: "Failed",
      value: failedFiles,
      className: "text-destructive",
    },
  ];

  return (
    <div className="container mx-auto px-4 py-10 sm:px-6 md:py-14 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-8">
        {/* Page header */}

        <div>
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">
            Upload documents
          </h1>

          <p className="mt-3 max-w-2xl text-base text-muted-foreground md:text-lg">
            Upload PDFs to your knowledge base and make their content searchable
            in chat.
          </p>
        </div>

        {/* Summary statistics */}

        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {statistics.map((item) => (
            <div
              key={item.label}
              className="rounded-xl border bg-card p-4 shadow-sm"
            >
              <p className="text-sm text-muted-foreground">{item.label}</p>

              {isLoadingFiles ? (
                <Skeleton className="mt-2 h-8 w-12" />
              ) : (
                <p
                  className={cn(
                    "mt-1 text-2xl font-semibold tabular-nums",
                    item.className,
                  )}
                >
                  {item.value.toLocaleString()}
                </p>
              )}
            </div>
          ))}
        </div>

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

                isLoading && "pointer-events-none opacity-50",
              )}
            >
              <div className="flex size-12 items-center justify-center rounded-xl border bg-background">
                <CloudUpload className="size-6 text-muted-foreground" />
              </div>

              <div className="space-y-1.5">
                <p className="text-base font-medium md:text-lg">
                  {isDragActive
                    ? "Drop your PDF here"
                    : "Choose a file or drag it here"}
                </p>

                <p className="text-sm font-normal text-muted-foreground">
                  Supports PDF files up to 500 MB.
                </p>

                <p className="text-xs font-normal text-muted-foreground">
                  Documents are processed in the background after uploading.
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
              disabled={isLoading}
              className="sr-only"
            />

            {/* Upload progress */}

            {isLoading && selectedFile && (
              <div className="space-y-4 rounded-lg border bg-muted/40 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border bg-background">
                    <FileText className="size-5 text-muted-foreground" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p
                      className="truncate text-sm font-medium"
                      title={selectedFile.name}
                    >
                      {selectedFile.name}
                    </p>

                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {formatSize(selectedFile.size)}
                    </p>
                  </div>

                  <Loader2 className="size-4 shrink-0 animate-spin text-muted-foreground" />
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">
                      Uploading your PDF...
                    </span>

                    <span className="font-mono text-xs tabular-nums text-muted-foreground">
                      {uploadProgress}%
                    </span>
                  </div>

                  <Progress
                    value={uploadProgress}
                    aria-label="PDF upload progress"
                    className="h-2"
                  />

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span>
                      {formatSize((selectedFile.size * uploadProgress) / 100)}{" "}
                      of {formatSize(selectedFile.size)}
                    </span>

                    <span>Please keep this page open.</span>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-muted-foreground">
                  Once the upload is complete, you can navigate to another page
                  while your document is processed in the background.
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
                    "border-emerald-500/30 bg-emerald-500/5",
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

        {/* Uploaded documents panel */}

        <Panel
          title="Uploaded documents"
          meta={
            <div className="flex items-center gap-3">
              {!isLoadingFiles && (
                <span className="font-mono text-xs text-muted-foreground">
                  {totalFiles} {totalFiles === 1 ? "file" : "files"}
                </span>
              )}

              <Button
                variant="outline"
                size="sm"
                disabled={isRefreshing || isLoadingFiles}
                onClick={() => void fetchUploadedFiles(true)}
              >
                <RefreshCw
                  className={cn(
                    "size-3.5",
                    (isRefreshing || isLoadingFiles) && "animate-spin",
                  )}
                />
                Refresh
              </Button>
            </div>
          }
          footer={
            uploadedFiles.length > 0 ? (
              <footer className="flex flex-wrap items-center justify-between gap-2 border-t bg-muted/40 px-4 py-2.5 text-xs text-muted-foreground sm:px-5">
                <span>
                  Total chunks:{" "}
                  <span className="font-mono text-foreground">
                    {totalChunks.toLocaleString()}
                  </span>
                </span>

                {hasActiveFiles && (
                  <span className="flex items-center gap-1.5">
                    <span className="size-2 animate-pulse rounded-full bg-emerald-500" />
                    Auto-refresh enabled
                  </span>
                )}
              </footer>
            ) : null
          }
        >
          {/* Initial loading state */}

          {isLoadingFiles ? (
            <div className="space-y-3 p-4 sm:p-5">
              {[1, 2, 3].map((item) => (
                <Skeleton key={item} className="h-12 w-full" />
              ))}
            </div>
          ) : uploadedFiles.length === 0 ? (
            /* Empty state */

            <div className="flex flex-col items-center px-6 py-14 text-center">
              <div className="mb-4 flex size-12 items-center justify-center rounded-xl border bg-muted/40">
                <FileText className="size-6 text-muted-foreground" />
              </div>

              <h3 className="font-medium">No documents yet</h3>

              <p className="mt-1 text-sm text-muted-foreground">
                Upload your first PDF to start asking questions.
              </p>
            </div>
          ) : (
            <>
              {/* Documents table */}

              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="px-4 sm:px-5">File name</TableHead>

                    <TableHead>Size</TableHead>

                    <TableHead className="text-right">Chunks</TableHead>

                    <TableHead>Status</TableHead>

                    <TableHead className="hidden md:table-cell">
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

                      <TableCell className="px-4 font-medium sm:px-5">
                        <div className="flex items-center gap-2.5">
                          <FileText className="size-4 shrink-0 text-muted-foreground" />

                          <span
                            className="block max-w-[140px] truncate sm:max-w-[200px] lg:max-w-[260px]"
                            title={file.name}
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
                        {file.status === "processing" && file.chunkCount > 0 ? (
                          <span>
                            {file.processedChunks.toLocaleString()}/
                            {file.chunkCount.toLocaleString()}
                          </span>
                        ) : file.status === "completed" ? (
                          file.chunkCount.toLocaleString()
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>

                      {/* Processing status */}

                      <TableCell>
                        <FileStatusBadge
                          status={file.status}
                          progress={file.progress}
                          processedChunks={file.processedChunks}
                          chunkCount={file.chunkCount}
                          errorMessage={file.errorMessage}
                          attemptCount={file.attemptCount}
                          maxAttempts={file.maxAttempts}
                          nextRetryAt={file.nextRetryAt}
                          dataPurgedAt={file.dataPurgedAt}
                        />
                      </TableCell>

                      {/* Uploaded date */}

                      <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground md:table-cell">
                        {formatDate(file.createdAt)}
                      </TableCell>

                      {/* Actions */}

                      <TableCell className="px-4 text-right sm:px-5">
                        <div className="flex items-center justify-end gap-1">
                          {/* Retry failed PDF */}

                          {file.status === "failed" && !file.dataPurgedAt && (
                            <Button
                              variant="ghost"
                              size="icon"
                              disabled={
                                retryingFileId !== null ||
                                deletingFileId !== null
                              }
                              onClick={() => void handleRetry(file.id)}
                              aria-label={`Retry processing ${file.name}`}
                              title="Retry processing"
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
                                  retryingFileId !== null
                                }
                                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                aria-label={`Delete ${file.name}`}
                                title="Delete document"
                              >
                                {deletingFileId === file.id ? (
                                  <Loader2 className="size-4 animate-spin" />
                                ) : (
                                  <Trash2 className="size-4" />
                                )}
                              </Button>
                            </AlertDialogTrigger>

                            <AlertDialogContent className="max-w-md">
                              <AlertDialogHeader>
                                <AlertDialogTitle>
                                  Delete this file?
                                </AlertDialogTitle>
                                <AlertDialogDescription>
                                  This document ({file.name}) will be removed
                                  from your uploaded files and excluded from
                                  future chatbot responses. Its remaining stored
                                  data will be permanently deleted after 30
                                  days.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancel</AlertDialogCancel>
                                <AlertDialogAction
                                  className="bg-destructive text-white hover:bg-destructive/90"
                                  onClick={() => void handleDelete(file.id)}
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

              {/* Pagination */}

              {totalPages > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3 sm:px-5">
                  <span className="text-xs text-muted-foreground">
                    Showing {(currentPage - 1) * PAGE_SIZE + 1} to{" "}
                    {Math.min(currentPage * PAGE_SIZE, totalFiles)} of{" "}
                    {totalFiles} documents
                  </span>

                  <Pagination className="mx-0 w-auto">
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

                            setPage(Math.max(1, currentPage - 1));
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

                            setPage(Math.min(totalPages, currentPage + 1));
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
