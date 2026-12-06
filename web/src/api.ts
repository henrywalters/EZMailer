import { hauth, session } from './session';

export class ApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}

const base = import.meta.env.VITE_API_URL.replace(/\/$/, '');

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const token = await hauth.getAccessToken();
  if (!token) {
    await hauth.login();
    throw new ApiError(401, 'Signing in again');
  }
  const headers: Record<string, string> = {authorization: `Bearer ${token}`};
  if (session.organizationId) {
    headers['x-organization-id'] = session.organizationId;
  }
  if (body !== undefined) {
    headers['content-type'] = 'application/json';
  }

  const res = await fetch(`${base}/${path.replace(/^\//, '')}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    const message = Array.isArray(data?.message) ? data.message.join('. ') : data?.message ?? res.statusText;
    throw new ApiError(res.status, message);
  }
  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body ?? {}),
  put: <T>(path: string, body: unknown) => request<T>('PUT', path, body),
  delete: (path: string) => request<void>('DELETE', path),
};
