// Reads the JWT payload without verifying it. Display decisions only; the backend enforces access.
export function decodeJwtPayload(token: string | null): Record<string, unknown> | null {
  if (!token) return null;
  try {
    const payload: unknown = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
    return payload && typeof payload === "object" ? (payload as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

// A platform admin token carries no customer_id.
export function isPlatformAdminToken(token: string | null): boolean {
  const payload = decodeJwtPayload(token);
  return payload !== null && !payload.customer_id;
}
