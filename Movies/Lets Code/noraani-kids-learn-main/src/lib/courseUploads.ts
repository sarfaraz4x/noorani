import { supabase } from "@/integrations/supabase/client";

export type CourseUploadKind = "thumbnail" | "video" | "audio" | "resource";

type UploadOptions = {
  courseId: string;
  kind: CourseUploadKind;
  file: File;
  signal?: AbortSignal;
  onProgress?: (progress: number) => void;
};

const abortError = () => Object.assign(new Error("Upload canceled"), { name: "AbortError" });
const encodeObjectKey = (key: string) => key.split("/").map(encodeURIComponent).join("/");

/**
 * Upload one course asset with the existing teacher-authorized R2 Edge Function.
 * The XHR is deliberate: fetch does not expose upload progress in browsers and
 * XHR.abort() terminates the actual direct-to-R2 request.
 */
export async function uploadCourseFile({ courseId, kind, file, signal, onProgress }: UploadOptions) {
  if (signal?.aborted) throw abortError();
  const publicBase = (import.meta.env.VITE_R2_PUBLIC_BASE || "").replace(/\/$/, "");
  const prepareUpload = (uploadKind: CourseUploadKind) => supabase.functions.invoke("r2-upload-url", {
    body: { courseId, kind: uploadKind, fileName: file.name, contentType: file.type || "application/octet-stream", fileSize: file.size },
  });
  let { data, error } = await prepareUpload(kind);
  if (kind === "audio" && error) {
    let serverMessage = "";
    try { serverMessage = (await error.context?.clone?.().json())?.error || ""; } catch { /* use the standard error */ }
    if (/invalid upload type/i.test(serverMessage || error.message || "")) ({ data, error } = await prepareUpload("resource"));
  }
  if (signal?.aborted) throw abortError();
  if (error || !data?.uploadUrl || !data?.objectKey) {
    throw new Error(error?.message || "Could not prepare the R2 upload.");
  }
  const deliveryUrl = data.publicUrl || (publicBase ? `${publicBase}/${encodeObjectKey(data.objectKey)}` : "");
  if (!deliveryUrl) throw new Error("The upload service did not provide a playback URL.");

  await new Promise<void>((resolve, reject) => {
    const request = new XMLHttpRequest();
    const cancel = () => request.abort();
    const cleanup = () => signal?.removeEventListener("abort", cancel);
    request.open("PUT", data.uploadUrl);
    request.setRequestHeader("Content-Type", file.type || "application/octet-stream");
    request.upload.onprogress = (event) => {
      if (event.lengthComputable) onProgress?.(event.loaded / event.total);
    };
    request.onerror = () => { cleanup(); reject(new Error("R2 upload could not connect. Check the bucket CORS policy and your connection.")); };
    request.onabort = () => { cleanup(); reject(abortError()); };
    request.onload = () => {
      cleanup();
      if (request.status >= 200 && request.status < 300) resolve();
      else reject(new Error(`R2 rejected the upload (${request.status}).`));
    };
    signal?.addEventListener("abort", cancel, { once: true });
    if (signal?.aborted) { request.abort(); return; }
    request.send(file);
  });

  onProgress?.(1);
  return deliveryUrl;
}
