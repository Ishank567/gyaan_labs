import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL, hasSupabase } from "./env";

/** Per-request client that carries the signed-in user's session (for RLS). */
export async function serverClient(): Promise<SupabaseClient | null> {
  if (!hasSupabase) return null;
  const store = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Called from a Server Component: the proxy refreshes the session instead.
        }
      },
    },
  });
}

/** Cookie-less anonymous client for public content, safe to use inside cached functions. */
export function publicClient(): SupabaseClient | null {
  if (!hasSupabase) return null;
  return createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
}

export async function currentUser() {
  const sb = await serverClient();
  if (!sb) return { user: null, isAdmin: false };
  const { data } = await sb.auth.getUser();
  const user = data.user;
  if (!user) return { user: null, isAdmin: false };
  const { data: prof } = await sb.from("profiles").select("role").eq("id", user.id).maybeSingle();
  return { user, isAdmin: prof?.role === "admin" || prof?.role === "editor" };
}
