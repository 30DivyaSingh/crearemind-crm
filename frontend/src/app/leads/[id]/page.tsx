"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import StateMessage from "@/components/ui/StateMessage";
import { apiRequest } from "@/services/api";
import ConvertLead from "./ConvertLead";
import { getToken as readToken } from "@/services/session";

const fields = [
  { name: "name", label: "Lead name", type: "text" },
  { name: "email", label: "Email", type: "email" },
  { name: "phone", label: "Phone", type: "tel" },
  { name: "companyName", label: "Company name", type: "text" },
  { name: "source", label: "Source", type: "text" },
] as const;

type Lead = Partial<Record<(typeof fields)[number]["name"] | "notes" | "status", string>>;

const getToken = () => readToken() ?? undefined;

export default function LeadDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [lead, setLead] = useState<Lead | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const result = await apiRequest<{ data: Lead }>(`/api/leads/${id}`, {}, getToken());
        setLead(result.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load the lead.");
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
      const result = await apiRequest<{ data: Lead; duplicates: { name: string }[] }>(
        `/api/leads/${id}`,
        { method: "PATCH", body: JSON.stringify(data) },
        getToken()
      );
      setLead(result.data); // so the Convert form appears once Qualified is saved
      const names = result.duplicates.map((d) => d.name).join(", ");
      setMessage(names ? `Changes saved. Possible duplicate of: ${names}` : "Changes saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the changes.");
    } finally {
      setBusy(false);
    }
  }

  async function handleArchive() {
    if (!window.confirm("Archive this lead?")) return;
    setBusy(true);
    setError("");

    try {
      await apiRequest(`/api/leads/${id}`, { method: "DELETE" }, getToken());
      router.push("/leads");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not archive the lead.");
      setBusy(false);
    }
  }

  return (
    <div className="max-w-md p-6">
      <Link href="/leads" className="underline">Back to leads</Link>
      <h2 className="my-4 text-2xl font-bold">Lead Details</h2>

      {!lead ? (
        <StateMessage message={error || "Loading lead..."} />
      ) : (
        <form onSubmit={handleSave} className="space-y-3">
          {fields.map((field) => (
            <label key={field.name} className="block">
              {field.label}
              <input
                name={field.name}
                type={field.type}
                required={field.name === "name"}
                defaultValue={lead[field.name] ?? ""}
                className="mt-1 w-full rounded border px-3 py-2"
              />
            </label>
          ))}

          {lead.status === "Converted" ? (
            <p>Status: Converted</p>
          ) : (
            <label className="block">
              Status
              <select
                name="status"
                defaultValue={lead.status}
                className="mt-1 w-full rounded border bg-transparent px-3 py-2"
              >
                {["New", "Contacted", "Qualified"].map((s) => (
                  <option key={s} value={s} className="text-black">{s}</option>
                ))}
              </select>
            </label>
          )}

          <label className="block">
            Notes
            <textarea
              name="notes"
              rows={3}
              maxLength={1000}
              defaultValue={lead.notes ?? ""}
              className="mt-1 w-full rounded border px-3 py-2"
            />
          </label>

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

      {lead?.status === "Qualified" && (
        <ConvertLead leadId={id} defaultTitle={`${lead.companyName || lead.name} deal`} />
      )}
    </div>
  );
}