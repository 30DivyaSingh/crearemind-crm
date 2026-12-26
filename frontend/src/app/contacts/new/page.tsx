"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { apiRequest } from "@/services/api";

type Company = { _id: string; name: string };
type Duplicate = { _id: string; name: string; email?: string; phone?: string };

const fields = [
  { name: "name", label: "Contact name", type: "text", required: true },
  { name: "email", label: "Email", type: "email" },
  { name: "phone", label: "Phone", type: "tel" },
  { name: "jobTitle", label: "Job title", type: "text" },
];

// Temporary: switch to the shared helper once the login is merged
const getToken = () => localStorage.getItem("token") ?? undefined;

export default function NewContactPage() {
  const router = useRouter();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [duplicates, setDuplicates] = useState<Duplicate[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const result = await apiRequest<{ data: Company[] }>("/api/companies", {}, getToken());
        setCompanies(result.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load companies.");
      }
    }
    load();
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");

    const data = Object.fromEntries(new FormData(event.currentTarget));

    try {
      const result = await apiRequest<{ duplicates: Duplicate[] }>(
        "/api/contacts",
        { method: "POST", body: JSON.stringify(data) },
        getToken()
      );
      // Saved either way; stay here only to show the warning
      if (result.duplicates.length > 0) setDuplicates(result.duplicates);
      else router.push("/contacts");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the contact.");
      setSaving(false);
    }
  }

  return (
    <div className="max-w-md p-6">
      <h2 className="mb-4 text-2xl font-bold">Add Contact</h2>

      {duplicates.length > 0 ? (
        <div role="alert" className="rounded border border-yellow-500 p-4">
          <p className="font-bold">Contact saved, but it may be a duplicate of:</p>
          <ul className="my-2 list-disc pl-5">
            {duplicates.map((d) => (
              <li key={d._id}>
                {d.name} {d.email} {d.phone}
              </li>
            ))}
          </ul>
          <Link href="/contacts" className="underline">Back to contacts</Link>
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
            Company
            <select name="company" className="mt-1 w-full rounded border bg-transparent px-3 py-2">
              <option value="" className="text-black">No company</option>
              {companies.map((c) => (
                <option key={c._id} value={c._id} className="text-black">{c.name}</option>
              ))}
            </select>
          </label>

          {error && <p role="alert" className="text-red-500">{error}</p>}

          <button type="submit" disabled={saving} className="rounded bg-blue-600 px-4 py-2 text-white">
            {saving ? "Saving..." : "Save contact"}
          </button>
          <Link href="/contacts" className="ml-4 underline">Cancel</Link>
        </form>
      )}
    </div>
  );
}