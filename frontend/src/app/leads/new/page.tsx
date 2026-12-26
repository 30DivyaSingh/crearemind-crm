"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { apiRequest } from "@/services/api";

type Duplicate = { _id: string; name: string; email?: string; phone?: string };

const fields = [
  { name: "name", label: "Lead name", type: "text", required: true },
  { name: "email", label: "Email", type: "email" },
  { name: "phone", label: "Phone", type: "tel" },
  { name: "companyName", label: "Company name", type: "text" },
  { name: "source", label: "Source (e.g. Website, Referral)", type: "text" },
];

export default function NewLeadPage() {
  const router = useRouter();
  const [duplicates, setDuplicates] = useState<Duplicate[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");

    const data = Object.fromEntries(new FormData(event.currentTarget));

    try {
      // Temporary: switch to getToken() once the shared login is merged
      const token = localStorage.getItem("token") ?? undefined;
      const result = await apiRequest<{ duplicates: Duplicate[] }>(
        "/api/leads",
        { method: "POST", body: JSON.stringify(data) },
        token
      );
      // Saved either way; stay here only to show the warning
      if (result.duplicates.length > 0) setDuplicates(result.duplicates);
      else router.push("/leads");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the lead.");
      setSaving(false);
    }
  }

  return (
    <div className="max-w-md p-6">
      <h2 className="mb-4 text-2xl font-bold">Add Lead</h2>

      {duplicates.length > 0 ? (
        <div role="alert" className="rounded border border-yellow-500 p-4">
          <p className="font-bold">Lead saved, but it may be a duplicate of:</p>
          <ul className="my-2 list-disc pl-5">
            {duplicates.map((d) => (
              <li key={d._id}>
                {d.name} {d.email} {d.phone}
              </li>
            ))}
          </ul>
          <Link href="/leads" className="underline">Back to leads</Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-3">
          {fields.map((field) => (
            <label key={field.name} className="block">
              {field.label}
              <input
                name={field.name}
                type={field.type}
                required={field.required}
                className="mt-1 w-full rounded border px-3 py-2"
              />
            </label>
          ))}

          <label className="block">
            Notes
            <textarea name="notes" rows={3} maxLength={1000} className="mt-1 w-full rounded border px-3 py-2" />
          </label>

          {error && <p role="alert" className="text-red-500">{error}</p>}

          <button type="submit" disabled={saving} className="rounded bg-blue-600 px-4 py-2 text-white">
            {saving ? "Saving..." : "Save lead"}
          </button>
          <Link href="/leads" className="ml-4 underline">Cancel</Link>
        </form>
      )}
    </div>
  );
}