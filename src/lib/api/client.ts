import { getApiBaseUrl } from "@/lib/config";

export class UnauthorizedError extends Error {
  readonly status = 401;
  constructor(message = "Unauthorized") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

export async function fetchBackend(
  path: string,
  options: Omit<RequestInit, "headers"> & {
    headers?: HeadersInit;
    apiAccessToken: string;
  },
): Promise<Response> {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const headers = new Headers(options.headers);
  headers.set("Authorization", `Bearer ${options.apiAccessToken}`);
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }

  return fetch(`${getApiBaseUrl()}${normalizedPath}`, {
    ...options,
    headers,
  });
}

export async function fetchBackendOrThrow(
  path: string,
  options: Omit<RequestInit, "headers"> & {
    headers?: HeadersInit;
    apiAccessToken: string;
  },
): Promise<Response> {
  const response = await fetchBackend(path, options);
  if (response.status === 401) {
    throw new UnauthorizedError();
  }
  return response;
}

export function messageFromNestErrorBody(body: string, fallback: string): string {
  try {
    const j = JSON.parse(body) as { message?: string | string[] };
    if (typeof j.message === "string") return j.message;
    if (Array.isArray(j.message)) return j.message.join(" ");
  } catch {
    /* not JSON */
  }
  return body.trim() || fallback;
}

export function attachHttpStatus(err: Error, status: number): Error {
  (err as Error & { status: number }).status = status;
  return err;
}
