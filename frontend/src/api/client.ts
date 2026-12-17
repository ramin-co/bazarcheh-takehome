export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function readJson<T>(response: Response, action: string): Promise<T> {
  if (!response.ok) {
    throw new ApiError(`${action} با خطا مواجه شد (${response.status}).`, response.status);
  }
  return response.json() as Promise<T>;
}
