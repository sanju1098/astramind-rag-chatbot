export const MAX_FILE_SIZE = 500 * 1024 * 1024;

export const UPLOAD_PART_SIZE = 2 * 1024 * 1024;

export const MAX_UPLOAD_PARTS = Math.ceil(MAX_FILE_SIZE / UPLOAD_PART_SIZE);

export const PDF_MIME_TYPE = "application/pdf";

export function getTotalParts(size: number) {
  return Math.ceil(size / UPLOAD_PART_SIZE);
}

export function validatePdfFile(file: {
  name: string;
  type: string;
  size: number;
}): string | null {
  if (file.size > MAX_FILE_SIZE) {
    return `File size is too large (${(file.size / (1024 * 1024)).toFixed(
      2,
    )} MB). Maximum allowed file size is 500 MB.`;
  }

  if (file.size <= 0) {
    return "The selected PDF file is empty.";
  }

  const isPdf =
    file.type === PDF_MIME_TYPE || file.name.toLowerCase().endsWith(".pdf");

  if (!isPdf) {
    return "Only PDF files are supported.";
  }

  return null;
}
