"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function signIn(_prev: string | null, formData: FormData): Promise<string | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (error) return "Wrong email or password.";

  if (data.user.app_metadata?.role !== "committee") {
    await supabase.auth.signOut();
    return "This account is not a committee member.";
  }
  redirect("/admin");
}
