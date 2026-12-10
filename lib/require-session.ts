import { redirect } from "next/navigation";
import { getSession, type SessionPayload } from "@/lib/session";

/**
 * Ensure the current request has a valid authenticated session.
 * Redirects to `/` if no session is present.
 */
export async function requireSession(): Promise<SessionPayload> {
  const session = await getSession();
  if (!session) {
    redirect("/");
  }
  return session;
}
