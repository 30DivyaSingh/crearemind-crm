"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import StateMessage from "@/components/ui/StateMessage";
import { apiRequest } from "@/services/api";

type Contact = {
  _id: string;
  name: string;
  email?: string;
  phone?: string;
  jobTitle?: string;
  company?: string;
};

type Company = { _id: string; name: string };

export default function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [companyNames, setCompanyNames] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        // Temporary: switch to getToken() once the shared login is merged
        const token = localStorage.getItem("token") ?? undefined;
        const [contactResult, companyResult] = await Promise.all([
          apiRequest<{ data: Contact[] }>("/api/contacts", {}, token),
          apiRequest<{ data: Company[] }>("/api/companies", {}, token),
        ]);
        setContacts(contactResult.data);
        setCompanyNames(
          Object.fromEntries(companyResult.data.map((c) => [c._id, c.name]))
        );
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load contacts.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const text = search.trim().toLowerCase();
  const visible = contacts.filter((contact) =>
    [contact.name, contact.email, contact.phone].some((value) =>
      value?.toLowerCase().includes(text)
    )
  );

  return (
    <div className="p-6">
      <h2 className="mb-4 text-2xl font-bold">Contacts</h2>
            <Link href="/contacts/new" className="mb-4 inline-block rounded bg-blue-600 px-4 py-2 text-white">
        Add Contact
      </Link>
      <br />

      <input
        type="search"
        aria-label="Search contacts"
        placeholder="Search by name, email or phone"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="mb-4 w-full max-w-sm rounded border px-3 py-2"
      />

      {loading ? (
        <StateMessage message="Loading contacts..." />
      ) : error ? (
        <StateMessage message={error} />
      ) : visible.length === 0 ? (
        <StateMessage message="No contacts found." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border text-left">
            <thead>
              <tr className="border-b">
                <th className="p-2">Name</th>
                <th className="p-2">Job title</th>
                <th className="p-2">Company</th>
                <th className="p-2">Email</th>
                <th className="p-2">Phone</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((contact) => (
                <tr key={contact._id} className="border-b">
                  <td className="p-2">
  <Link href={`/contacts/${contact._id}`} className="underline">{contact.name}</Link>
</td>
                  <td className="p-2">{contact.jobTitle || "-"}</td>
                  <td className="p-2">{companyNames[contact.company ?? ""] || "-"}</td>
                  <td className="p-2">{contact.email || "-"}</td>
                  <td className="p-2">{contact.phone || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}