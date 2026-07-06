"use client";

import { useActionState } from "react";
import { sendReminders } from "@/lib/actions";

export default function ReminderButton() {
  const [state, formAction, pending] = useActionState(
    async () => sendReminders(),
    null as { ok: boolean; message: string } | null
  );

  return (
    <div className="flex items-center gap-3 flex-wrap">
      <form action={formAction}>
        <button
          type="submit"
          disabled={pending}
          className="rounded-lg bg-navy-700 hover:bg-navy-800 text-white px-4 py-2 text-sm font-medium disabled:opacity-60"
        >
          {pending ? "Gönderiliyor..." : "✉ E-posta Hatırlatması Gönder"}
        </button>
      </form>
      {state && (
        <p className={`text-sm ${state.ok ? "text-emerald-700" : "text-red-600"}`}>{state.message}</p>
      )}
    </div>
  );
}
