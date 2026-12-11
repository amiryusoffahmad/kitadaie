import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function getSession() {
  return auth.api.getSession({ headers: await headers() });
}

export async function requireContentAdmin() {
  const session = await getSession();
  if (!session?.user) {
    return { session: null, error: "Unauthorized", status: 401 };
  }

  const role = await db("user_roles")
    .where({ user_id: session.user.id })
    .whereIn("role", ["admin", "super_admin"])
    .first();

  if (!role) {
    return { session, error: "Content management requires admin access", status: 403 };
  }

  return { session, error: null, status: 200 };
}
