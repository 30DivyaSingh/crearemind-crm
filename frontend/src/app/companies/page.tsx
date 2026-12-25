"use client";

import { useEffect, useState } from "react";
import StateMessage from "@/components/ui/StateMessage";
import { apiRequest } from "@/services/api";
import Link from "next/link";

type Company = {
  _id: string;
  name: string;
  industry?: string;
  email?: string;
  phone?: string;
};

export default function CompaniesPage() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        // Temporary: the team has no login page yet
        const token = localStorage.getItem("token") ?? undefined;
        const result = await apiRequest<{ data: Company[] }>("/api/companies", {}, token);
        setCompanies(result.data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not load companies.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const visible = companies.filter((company) =>
    company.name.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <div className="p-6">
      <h2 className="mb-4 text-2xl font-bold">Companies</h2>
            <Link href="/companies/new" className="mb-4 inline-block rounded bg-blue-600 px-4 py-2 text-white">
        Add Company
      </Link>
      <br />

      <input
        type="search"
        aria-label="Search companies"
        placeholder="Search companies"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="mb-4 w-full max-w-sm rounded border px-3 py-2"
      />

      {loading ? (
        <StateMessage message="Loading companies..." />
      ) : error ? (
        <StateMessage message={error} />
      ) : visible.length === 0 ? (
        <StateMessage message="No companies found." />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border text-left">
            <thead>
              <tr className="border-b">
                <th className="p-2">Name</th>
                <th className="p-2">Industry</th>
                <th className="p-2">Email</th>
                <th className="p-2">Phone</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((company) => (
                <tr key={company._id} className="border-b">
                  <td className="p-2">
  <Link href={`/companies/${company._id}`} className="underline">{company.name}</Link>
</td>
                  <td className="p-2">{company.industry || "-"}</td>
                  <td className="p-2">{company.email || "-"}</td>
                  <td className="p-2">{company.phone || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}