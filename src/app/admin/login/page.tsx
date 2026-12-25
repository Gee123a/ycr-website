"use client";

import { useActionState } from "react";
import { signIn } from "./actions";

// Minimal committee login so the /admin guard in src/proxy.ts has somewhere to send people.
// Lives in Dave's folder; he can restyle it freely.
export default function AdminLoginPage() {
  const [error, action, pending] = useActionState(signIn, null);

  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-4 px-4 py-12">
      <h1 className="text-xl font-extrabold">Committee sign in</h1>
      <form action={action} className="flex flex-col gap-3">
        <input name="email" type="email" required autoComplete="email" placeholder="Email" className="min-h-11 rounded-xl border px-3" />
        <input name="password" type="password" required autoComplete="current-password" placeholder="Password" className="min-h-11 rounded-xl border px-3" />
        {error && <p role="alert" className="text-sm font-bold">{error}</p>}
        <button disabled={pending} className="min-h-11 rounded-xl bg-road px-4 text-sm font-extrabold text-on-road hover:bg-road-hover">
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
