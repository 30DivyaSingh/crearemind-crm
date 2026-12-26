"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import StateMessage from "@/components/ui/StateMessage";
import { apiRequest } from "@/services/api";

type Lead = {
  _id: string;
  name: string;
  companyName?: string;
  email?: string;
  phone?: string;
  status: string;
};

const statuses = ["New", "Contacted", "Qualified", "Converted"];

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let outdated = false; // ignore replies to older searches

    async function load() {
      try {
        // Temporary: switch to getToken() once the shared login is merged
        const token = localStorage.getItem("token") ?? undefined;
        const query = new URLSearchParams({ q: search.trim(), status });
        const result = await apiRequest<{ data: Lead[] }>(`/api/leads?${query}`, {}, token);
        if (outdated) return;
        setLeads(result.data);
        setError("");
      } catch (err) {
        if (!outdated) setError(err instanceof Error ? err.message : "Could not load leads.");
      } finally {
        if (!outdated) setLoading(false);
      }
    }
    load();

    return () => {
      outdated = true;
    };
  }, [search, status]);

  return (
    <div className="p-6">
      <h2 className="mb-4 text-2xl font-bold">Leads</h2>
            <Link href="/leads/new" className="mb-4 inline-block rounded bg-blue-600 px-4 py-2 text-white">
        Add Lead
      </Link>

      <div className="mb-4 flex flex-wrap gap-3">
        <input
          type="search"
          aria-label="Search leads"
          placeholder="Search leads"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full max-w-sm rounded border px-3 py-2"
        />
        <select
          aria-label="Filter by status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded border bg-transparent px-3 py-2"
        >
          <option value="" className="text-black">All statuses</option>
          {statuses.map((s) => (
            <option key={s} value={s} className="text-black">{s}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <StateMessage message="Loading leads..." />
      ) : error ? (
        <StateMessage message={error} />
      ) : leads.length === 0 ? (
        <StateMessage message="No leads found." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border text-left">
            <thead>
              <tr className="border-b">
                <th className="p-2">Name</th>
                <th className="p-2">Company</th>
                <th className="p-2">Email</th>
                <th className="p-2">Phone</th>
                <th className="p-2">Status</th>
              </tr>
            </thead>
            <tbody>
              {leads.map((lead) => (
                <tr key={lead._id} className="border-b">
                  <td className="p-2">
  <Link href={`/leads/${lead._id}`} className="underline">{lead.name}</Link>
</td>
                  <td className="p-2">{lead.companyName || "-"}</td>
                  <td className="p-2">{lead.email || "-"}</td>
                  <td className="p-2">{lead.phone || "-"}</td>
                  <td className="p-2">{lead.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}