import { headers } from "next/headers";
import { auth } from "@/lib/auth";

export type AuthSession = NonNullable<Awaited<ReturnType<typeof auth.api.getSession>>>;

export class UnauthorizedError extends Error {
  constructor() {
    super("Unauthorized");
    this.name = "UnauthorizedError";
  }
}

export class AuthorizationError extends Error {
  constructor() {
    super("Forbidden");
    this.name = "AuthorizationError";
  }
}

/**
 * Resolve the session from the request headers. Callers must use the returned
 * user id for all ownership predicates; request/form userId values are never
 * authority.
 */
export async function requireSession(): Promise<AuthSession> {
  const currentSession = await auth.api.getSession({ headers: await headers() });

  if (!currentSession?.user?.id) {
    throw new UnauthorizedError();
  }

  return currentSession as AuthSession;
}

export async function requireUserId(): Promise<string> {
  const currentSession = await requireSession();
  return currentSession.user.id;
}

export function assertOwnedBy(currentUserId: string, ownerUserId: string): void {
  if (currentUserId !== ownerUserId) {
    throw new AuthorizationError();
  }
}

export function isAuthError(error: unknown): error is UnauthorizedError | AuthorizationError {
  return error instanceof UnauthorizedError || error instanceof AuthorizationError;
}
