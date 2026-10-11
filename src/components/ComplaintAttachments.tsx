import React, { useRef, useState } from 'react';
import { FileText, Image as ImageIcon, Paperclip, X } from 'lucide-react';

// ---------------------------------------------------------------------------
// SHARED COMPLAINT ATTACHMENT KIT
// Used by both the staff Complaint System page and the public client portal.
// Files are read client-side into base64 data URLs and ride the message JSON;
// the server independently re-validates type + size (see server/complaints.ts).
// ---------------------------------------------------------------------------

export interface ComplaintAttachment {
  name: string;
  type: string;
  size: number;
  data: string;
}

/** Mirror of the server limits — keep in sync with server/complaints.ts. */
export const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
export const MAX_ATTACHMENTS_PER_MESSAGE = 4;

const ACCEPTED_TYPES =
  'image/png,image/jpeg,image/gif,image/webp,image/bmp,image/svg+xml,' +
  'application/pdf,text/plain,text/csv,text/markdown,application/json,' +
  'application/msword,' +
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document,' +
  'application/vnd.ms-excel,' +
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,' +
  'application/zip,application/gzip,application/x-tar';

const ATTACHMENT_ERROR =
  `Up to ${MAX_ATTACHMENTS_PER_MESSAGE} files, ${Math.round(MAX_ATTACHMENT_BYTES / 1024 / 1024)} MB each — ` +
  'images, PDF, text/CSV, Office documents or zip.';

/** Human-readable byte size (1.2 MB, 340 KB …). */
export const formatBytes = (bytes: number): string => {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

/**
 * Reads the picked File objects into base64 data-URL attachments, enforcing
 * the shared caps. Returns the accepted files plus an error message when
 * something was rejected (rejected files are dropped, accepted ones kept).
 */
export function readFilesAsAttachments(
  files: FileList | null,
  current: ComplaintAttachment[]
): Promise<{ attachments: ComplaintAttachment[]; error: string | null }> {
  return new Promise((resolve) => {
    if (!files || files.length === 0) {
      resolve({ attachments: current, error: null });
      return;
    }
    const accepted: ComplaintAttachment[] = [];
    let error: string | null = null;
    const remaining = MAX_ATTACHMENTS_PER_MESSAGE - current.length;
    const queue = Array.from(files);
    if (queue.length > remaining && remaining <= 0) {
      resolve({ attachments: current, error: `At most ${MAX_ATTACHMENTS_PER_MESSAGE} attachments per message.` });
      return;
    }
    let pending = 0;
    const finish = () => {
      if (pending > 0) return;
      resolve({
        attachments: [...current, ...accepted].slice(0, MAX_ATTACHMENTS_PER_MESSAGE),
        error,
      });
    };
    for (const file of queue) {
      if (accepted.length >= remaining) {
        error = `Only ${MAX_ATTACHMENTS_PER_MESSAGE} attachments per message — extra files were skipped.`;
        continue;
      }
      if (file.size > MAX_ATTACHMENT_BYTES) {
        error = `"${file.name}" is larger than ${formatBytes(MAX_ATTACHMENT_BYTES)} and was skipped.`;
        continue;
      }
      if (file.type && !ACCEPTED_TYPES.split(',').includes(file.type.toLowerCase())) {
        error = `"${file.name}" (${file.type || 'unknown type'}) is not an accepted file type.`;
        continue;
      }
      pending += 1;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string' && reader.result.startsWith('data:')) {
          accepted.push({
            name: file.name.slice(0, 255),
            type: (file.type || 'application/octet-stream').toLowerCase(),
            size: file.size,
            data: reader.result,
          });
        } else {
          error = `"${file.name}" could not be read.`;
        }
        pending -= 1;
        finish();
      };
      reader.onerror = () => {
        error = `"${file.name}" could not be read.`;
        pending -= 1;
        finish();
      };
      reader.readAsDataURL(file);
    }
    finish();
  });
}

// ---------------------------------------------------------------------------
// Attachment picker button + pending chips (composer area)
// ---------------------------------------------------------------------------

export const AttachmentPicker: React.FC<{
  attachments: ComplaintAttachment[];
  onChange: (attachments: ComplaintAttachment[]) => void;
  disabled?: boolean;
  onError?: (message: string | null) => void;
}> = ({ attachments, onChange, disabled, onError }) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = async (files: FileList | null) => {
    const { attachments: next, error } = await readFilesAsAttachments(files, attachments);
    onChange(next);
    onError?.(error);
  };

  return (
    <div className="flex flex-col items-start gap-1">
      {attachments.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {attachments.map((attachment, index) => (
            <span
              key={`${attachment.name}-${index}`}
              className="inline-flex max-w-[220px] items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-2 py-1 text-[10px] font-semibold text-slate-600 dark:text-slate-300 shadow-xs"
              title={`${attachment.name} · ${formatBytes(attachment.size)}`}
            >
              {attachment.type.startsWith('image/') ? (
                <ImageIcon className="h-3 w-3 shrink-0 text-indigo-500" />
              ) : (
                <FileText className="h-3 w-3 shrink-0 text-indigo-500" />
              )}
              <span className="truncate">{attachment.name}</span>
              <span className="shrink-0 text-slate-400">{formatBytes(attachment.size)}</span>
              <button
                type="button"
                onClick={() => onChange(attachments.filter((_, i) => i !== index))}
                className="shrink-0 rounded p-0.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-rose-500"
                aria-label={`Remove ${attachment.name}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      )}
      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (!disabled) void handleFiles(event.dataTransfer.files);
        }}
        className={dragging ? 'rounded-lg ring-2 ring-indigo-300' : ''}
      >
        <button
          type="button"
          disabled={disabled}
          onClick={() => inputRef.current?.click()}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-500 hover:border-indigo-300 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-50"
          title={ATTACHMENT_ERROR}
          aria-label="Attach files"
        >
          <Paperclip className="h-4 w-4" />
        </button>
      </div>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ACCEPTED_TYPES}
        className="hidden"
        onChange={(event) => {
          void handleFiles(event.target.files);
          // Reset so re-picking the same file fires onChange again.
          event.target.value = '';
        }}
      />
    </div>
  );
};

// ---------------------------------------------------------------------------
// Attachment renderer (message bubbles)
// ---------------------------------------------------------------------------

/**
 * Renders a message's attachments: images as clickable thumbnails, other
 * files as download chips (data URLs support the download attribute).
 * `onStaffBubble` styles for the indigo staff bubbles vs. the white client ones.
 */
export const AttachmentList: React.FC<{
  attachments: ComplaintAttachment[];
  onStaffBubble?: boolean;
}> = ({ attachments, onStaffBubble }) => {
  if (!attachments || attachments.length === 0) return null;
  return (
    <div className="mt-2 space-y-1.5">
      {attachments.map((attachment, index) => {
        if (attachment.type.startsWith('image/')) {
          return (
            <a
              key={`${attachment.name}-${index}`}
              href={attachment.data}
              target="_blank"
              rel="noreferrer"
              title={`${attachment.name} · ${formatBytes(attachment.size)}`}
              className="block overflow-hidden rounded-lg border border-white/20 hover:opacity-90"
            >
              <img
                src={attachment.data}
                alt={attachment.name}
                loading="lazy"
                className="max-h-40 w-auto max-w-full object-contain"
              />
            </a>
          );
        }
        return (
          <a
            key={`${attachment.name}-${index}`}
            href={attachment.data}
            download={attachment.name}
            className={`inline-flex max-w-full items-center gap-1.5 rounded-lg border px-2 py-1 text-[10px] font-semibold ${
              onStaffBubble
                ? 'border-white/25 bg-white/10 text-white hover:bg-white/20'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
            title={`${attachment.name} · ${formatBytes(attachment.size)}`}
          >
            <FileText className="h-3 w-3 shrink-0" />
            <span className="truncate">{attachment.name}</span>
            <span className={`shrink-0 ${onStaffBubble ? 'text-indigo-200' : 'text-slate-400'}`}>
              {formatBytes(attachment.size)}
            </span>
          </a>
        );
      })}
    </div>
  );
};
