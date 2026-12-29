"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { apiRequest } from "@/services/api";
import { getToken } from "@/services/session";

type Props = { leadId: string; defaultTitle: string };

export default function ConvertLead({ leadId, defaultTitle }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleConvert(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");

    try {
      const result = await apiRequest<{ data: { deal: { _id: string } } }>(
        `/api/leads/${leadId}/convert`,
        {
          method: "POST",
          body: JSON.stringify({ title: form.get("title"), value: Number(form.get("value")) }),
        },
        getToken() ?? undefined
      );
      router.push(`/deals/${result.data.deal._id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not convert the lead.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleConvert} className="mt-8 space-y-3 rounded border p-4">
      <h3 className="text-xl font-bold">Convert to deal</h3>

      <label className="block">
        Deal title
        <input name="title" required defaultValue={defaultTitle} className="mt-1 w-full rounded border px-3 py-2" />
      </label>

      <label className="block">
        Deal value
        <input name="value" type="number" min="0" step="any" required className="mt-1 w-full rounded border px-3 py-2" />
      </label>

      {error && <p role="alert" className="text-red-500">{error}</p>}

      <button type="submit" disabled={busy} className="rounded bg-green-700 px-4 py-2 text-white">
        {busy ? "Converting..." : "Convert lead"}
      </button>
    </form>
  );
}
