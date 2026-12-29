import type { UploadFile } from "antd";

import { fetchBackendWithAuth, unwrapBackendData } from "@/lib/auth-backend-client";

type UploadUrlResponse =
  | string[]
  | {
      data?: string[];
      publicUrls?: string[];
    };

type UploadManagedImagesParams = {
  endpoint: string;
  files: UploadFile[];
  uploadUrlError: string;
};

export function toRemoteUploadFile(url: string, index = 0): UploadFile {
  let fileName = url;

  try {
    const parsed = new URL(url);
    fileName = parsed.pathname.split("/").filter(Boolean).pop() ?? url;
  } catch {
    fileName = url.split("/").filter(Boolean).pop() ?? url;
  }

  return {
    uid: `remote-${index}-${fileName}`,
    name: fileName,
    status: "done",
    url,
  };
}

export function toExternalUrlUploadFile(url: string): UploadFile {
  const normalized = url.trim();
  const baseFile = toRemoteUploadFile(normalized, Date.now());
  return {
    ...baseFile,
    uid: `external-${Date.now()}-${baseFile.name}`,
    url: normalized,
  };
}

function stripTrailingSlashes(url: string) {
  let end = url.length;
  while (end > 0 && url.codePointAt(end - 1) === 47) {
    end -= 1;
  }
  return url.slice(0, end);
}

export function buildPublicUploadUrl(
  uploadUrl: string,
  publicBaseUrl = process.env.NEXT_PUBLIC_MEDIA_BASE_URL,
) {
  const parsed = new URL(uploadUrl);
  const cleanBase = publicBaseUrl?.trim() ? stripTrailingSlashes(publicBaseUrl.trim()) : "";

  if (cleanBase && parsed.hostname.toLowerCase().endsWith(".r2.cloudflarestorage.com")) {
    const segments = parsed.pathname.split("/").filter(Boolean);
    const objectKey = segments.length > 1 ? segments.slice(1).join("/") : segments.join("/");
    if (objectKey) {
      return `${cleanBase}/${objectKey}`;
    }
  }

  return `${parsed.protocol}//${parsed.host}${parsed.pathname}`;
}

export function isHttpUrl(value: string) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function getFileIdentity(file: UploadFile) {
  if (typeof file.url === "string" && file.url.trim()) {
    return `url:${file.url.trim()}`;
  }

  if (typeof file.thumbUrl === "string" && file.thumbUrl.trim()) {
    return `thumb:${file.thumbUrl.trim()}`;
  }

  if (file.originFileObj) {
    return `local:${file.uid}`;
  }

  return `fallback:${file.uid}:${file.name}`;
}

export function normalizeUploadFiles(files: UploadFile[], maxCount?: number) {
  const seen = new Set<string>();
  const deduped: UploadFile[] = [];

  for (const file of files) {
    const identity = getFileIdentity(file);
    if (seen.has(identity)) {
      continue;
    }

    seen.add(identity);
    deduped.push(file);
  }

  if (typeof maxCount === "number" && maxCount > 0 && deduped.length > maxCount) {
    return deduped.slice(deduped.length - maxCount);
  }

  return deduped;
}

export function buildPreviewImageUrls(files: UploadFile[]) {
  return files
    .map((file, index) => {
      if (typeof file.url === "string" && file.url.trim()) {
        return {
          key: file.uid || `remote-${index}`,
          url: file.url,
        };
      }

      if (typeof file.thumbUrl === "string" && file.thumbUrl.trim()) {
        return {
          key: file.uid || `thumb-${index}`,
          url: file.thumbUrl,
        };
      }

      if (file.originFileObj) {
        return {
          key: file.uid || `local-${index}`,
          url: URL.createObjectURL(file.originFileObj),
          temporary: true,
        };
      }

      return null;
    })
    .filter((entry): entry is { key: string; url: string; temporary?: boolean } => Boolean(entry));
}

export async function uploadManagedImages({
  endpoint,
  files,
  uploadUrlError,
}: UploadManagedImagesParams) {
  const remoteUrls = files
    .map((file) => file.url)
    .filter((url): url is string => typeof url === "string" && url.trim().length > 0);

  const localFiles = files.filter((file) => Boolean(file.originFileObj));
  if (!localFiles.length) {
    return remoteUrls;
  }

  const preparedUploads = localFiles.map((file) => {
    const originFile = file.originFileObj;
    const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
    const filetype = originFile?.type || file.type || "image/jpeg";

    return {
      originFile,
      extension,
      filetype,
    };
  });

  const signedUrlResponse = await fetchBackendWithAuth<UploadUrlResponse>(endpoint, {
    method: "POST",
    body: JSON.stringify({
      images: preparedUploads.map(({ filetype, extension }) => ({
        filetype,
        extension,
      })),
    }),
  });

  const signedUrls = unwrapBackendData(signedUrlResponse) ?? [];
  const backendPublicUrls =
    signedUrlResponse &&
    typeof signedUrlResponse === "object" &&
    !Array.isArray(signedUrlResponse) &&
    Array.isArray(signedUrlResponse.publicUrls)
      ? signedUrlResponse.publicUrls
      : [];
  if (signedUrls.length !== localFiles.length) {
    throw new Error(uploadUrlError);
  }

  const uploadedUrls: string[] = [];

  for (const [index, signedUrl] of signedUrls.entries()) {
    const prepared = preparedUploads[index];
    const originFile = prepared?.originFile;
    if (!originFile) {
      continue;
    }

    const uploadResponse = await fetch(signedUrl, {
      method: "PUT",
      mode: "cors",
      body: originFile,
      headers: {
        "Content-Type": prepared.filetype,
      },
    });

    if (!uploadResponse.ok) {
      throw new Error(`${uploadResponse.status} ${uploadResponse.statusText}`);
    }

    const explicitPublicUrl = backendPublicUrls[index]?.trim();
    uploadedUrls.push(explicitPublicUrl || buildPublicUploadUrl(signedUrl));
  }

  return [...remoteUrls, ...uploadedUrls];
}
