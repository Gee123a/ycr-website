import { createBrowserClient } from "@supabase/ssr";

// Browser client: anon key only, so RLS decides what it can read.
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
