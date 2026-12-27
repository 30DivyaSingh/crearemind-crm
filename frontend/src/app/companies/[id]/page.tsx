"use client";

import { getToken as readToken } from "@/services/session";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import StateMessage from "@/components/ui/StateMessage";
import { apiRequest } from "@/services/api";

const fields = [
  { name: "name", label: "Company name", type: "text", required: true },
  { name: "industry", label: "Industry", type: "text" },
  { name: "website", label: "Website", type: "text" },
  { name: "email", label: "Email", type: "email" },
  { name: "phone", label: "Phone", type: "tel" },
  { name: "address", label: "Address", type: "text" },
] as const;

type Company = Partial<Record<(typeof fields)[number]["name"], string>>;

const getToken = () => readToken() ?? undefined;

export default function CompanyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [company, setCompany] = useState<Company | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const result = await apiRequest<{ data: Company }>(`/api/companies/${id}`, {}, getToken());
        setCompany(result.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load the company.");
      }
    }
    load();
  }, [id]);

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");

    const data = Object.fromEntries(new FormData(event.currentTarget));

    try {
      await apiRequest(`/api/companies/${id}`, { method: "PATCH", body: JSON.stringify(data) }, getToken());
      setMessage("Changes saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the changes.");
    } finally {
      setBusy(false);
    }
  }

  async function handleArchive() {
    if (!window.confirm("Archive this company?")) return;
    setBusy(true);
    setError("");

    try {
      await apiRequest(`/api/companies/${id}`, { method: "DELETE" }, getToken());
      router.push("/companies");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not archive the company.");
      setBusy(false);
    }
  }

  return (
    <div className="max-w-md p-6">
      <Link href="/companies" className="underline">Back to companies</Link>
      <h2 className="my-4 text-2xl font-bold">Company Details</h2>

      {!company ? (
        <StateMessage message={error || "Loading company..."} />
      ) : (
        <form onSubmit={handleSave} className="space-y-3">
          {fields.map((field) => (
            <label key={field.name} className="block">
              {field.label}
              <input
                name={field.name}
                type={field.type}
                required={"required" in field}
                defaultValue={company[field.name] ?? ""}
                className="mt-1 w-full rounded border px-3 py-2"
              />
            </label>
          ))}

          {error && <p role="alert" className="text-red-500">{error}</p>}
          {message && <p role="status" className="text-green-500">{message}</p>}

          <button type="submit" disabled={busy} className="rounded bg-blue-600 px-4 py-2 text-white">
            Save changes
          </button>
          <button
            type="button"
            onClick={handleArchive}
            disabled={busy}
            className="ml-4 rounded bg-red-600 px-4 py-2 text-white"
          >
            Archive
          </button>
        </form>
      )}
    </div>
  );
}