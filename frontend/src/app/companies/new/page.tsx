"use client";

import { getToken } from "@/services/session";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { apiRequest } from "@/services/api";

const fields = [
  { name: "name", label: "Company name", type: "text", required: true },
  { name: "industry", label: "Industry", type: "text" },
  { name: "website", label: "Website", type: "text" },
  { name: "email", label: "Email", type: "email" },
  { name: "phone", label: "Phone", type: "tel" },
  { name: "address", label: "Address", type: "text" },
];

export default function NewCompanyPage() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");

    const data = Object.fromEntries(new FormData(event.currentTarget));

    try {
      const token = getToken() ?? undefined;
      await apiRequest("/api/companies", { method: "POST", body: JSON.stringify(data) }, token);
      router.push("/companies");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the company.");
      setSaving(false);
    }
  }

  return (
    <div className="max-w-md p-6">
      <h2 className="mb-4 text-2xl font-bold">Add Company</h2>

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

        {error && <p role="alert" className="text-red-500">{error}</p>}

        <button type="submit" disabled={saving} className="rounded bg-blue-600 px-4 py-2 text-white">
          {saving ? "Saving..." : "Save company"}
        </button>
        <Link href="/companies" className="ml-4 underline">Cancel</Link>
      </form>
    </div>
  );
}