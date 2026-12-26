"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import StateMessage from "@/components/ui/StateMessage";
import { apiRequest } from "@/services/api";

const fields = [
  { name: "name", label: "Contact name", type: "text" },
  { name: "email", label: "Email", type: "email" },
  { name: "phone", label: "Phone", type: "tel" },
  { name: "jobTitle", label: "Job title", type: "text" },
] as const;

type Contact = Partial<Record<(typeof fields)[number]["name"] | "company", string>>;
type Company = { _id: string; name: string };

// Temporary: switch to the shared helper once the login is merged
const getToken = () => localStorage.getItem("token") ?? undefined;

export default function ContactDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [contact, setContact] = useState<Contact | null>(null);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const [contactResult, companyResult] = await Promise.all([
          apiRequest<{ data: Contact }>(`/api/contacts/${id}`, {}, getToken()),
          apiRequest<{ data: Company[] }>("/api/companies", {}, getToken()),
        ]);
        setCompanies(companyResult.data);
        setContact(contactResult.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load the contact.");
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
      const result = await apiRequest<{ duplicates: { name: string }[] }>(
        `/api/contacts/${id}`,
        { method: "PATCH", body: JSON.stringify(data) },
        getToken()
      );
      const names = result.duplicates.map((d) => d.name).join(", ");
      setMessage(names ? `Changes saved. Possible duplicate of: ${names}` : "Changes saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save the changes.");
    } finally {
      setBusy(false);
    }
  }

  async function handleArchive() {
    if (!window.confirm("Archive this contact?")) return;
    setBusy(true);
    setError("");

    try {
      await apiRequest(`/api/contacts/${id}`, { method: "DELETE" }, getToken());
      router.push("/contacts");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not archive the contact.");
      setBusy(false);
    }
  }

  // Keep a link to an archived company instead of silently removing it
  const missingCompany =
    contact?.company && !companies.some((c) => c._id === contact.company);

  return (
    <div className="max-w-md p-6">
      <Link href="/contacts" className="underline">Back to contacts</Link>
      <h2 className="my-4 text-2xl font-bold">Contact Details</h2>

      {!contact ? (
        <StateMessage message={error || "Loading contact..."} />
      ) : (
        <form onSubmit={handleSave} className="space-y-3">
          {fields.map((field) => (
            <label key={field.name} className="block">
              {field.label}
              <input
                name={field.name}
                type={field.type}
                required={field.name === "name"}
                defaultValue={contact[field.name] ?? ""}
                className="mt-1 w-full rounded border px-3 py-2"
              />
            </label>
          ))}

          <label className="block">
            Company
            <select
              name="company"
              defaultValue={contact.company ?? ""}
              className="mt-1 w-full rounded border bg-transparent px-3 py-2"
            >
              <option value="" className="text-black">No company</option>
              {missingCompany && (
                <option value={contact.company} className="text-black">Archived company</option>
              )}
              {companies.map((c) => (
                <option key={c._id} value={c._id} className="text-black">{c.name}</option>
              ))}
            </select>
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
    </div>
  );
}