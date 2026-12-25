const API_URL = process.env.NEXT_PUBLIC_API_URL;

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
  token?: string
): Promise<T> {
  if (!API_URL) {
    throw new Error("API URL is not set. Check NEXT_PUBLIC_API_URL in .env.local.");
  }

  let response: Response;

  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });
  } catch {
    throw new Error("Cannot reach the server. Please try again.");
  }

  const data = await response.json().catch(() => null);

  if (data === null) {
    throw new Error("The server sent an unexpected response.");
  }

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data as T;
}