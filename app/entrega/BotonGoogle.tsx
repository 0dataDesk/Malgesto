"use client";

import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/browserClient";

export function BotonGoogle() {
  const [pending, setPending] = useState(false);

  const entrar = async () => {
    setPending(true);
    const { error } = await supabaseBrowser().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback`, queryParams: { prompt: "select_account" } },
    });
    if (error) setPending(false);
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-8">
      <button
        type="button"
        style={{ background: "oklch(0.64 0.170 28)", color: "oklch(0.99 0.006 85)" }}
        onClick={entrar}
        disabled={pending}
        className="rounded-xl px-6 py-3 font-bold disabled:opacity-60"
      >
        Entrar con Google
      </button>
    </div>
  );
}
