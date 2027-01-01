"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import StateMessage from "@/components/ui/StateMessage";
import { getDeals } from "@/services/deals";
import type { Deal } from "@/services/deals";

export default function DealsPage() {
  const [deals, setDeals] = useState<Deal[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    getDeals()
      .then((result) => {
        if (!cancelled) setDeals(result);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load deals.");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="p-6">
      <h2 className="mb-4 text-2xl font-bold">Deals</h2>

      {error && <p role="alert" className="text-red-700">{error}</p>}
      {!error && !deals && <StateMessage message="Loading deals..." />}
      {deals?.length === 0 && <StateMessage message="No deals yet" />}

      {deals && deals.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full border text-left">
            <thead>
              <tr className="border-b">
                <th className="p-2">Title</th>
                <th className="p-2">Company</th>
                <th className="p-2">Contact</th>
                <th className="p-2">Value</th>
                <th className="p-2">Stage</th>
              </tr>
            </thead>
            <tbody>
              {deals.map((deal) => (
                <tr key={deal._id} className="border-b">
                  <td className="p-2">
                    <Link href={`/deals/${deal._id}`} className="underline">{deal.title}</Link>
                  </td>
                  <td className="p-2">{deal.companyId?.name ?? "-"}</td>
                  <td className="p-2">{deal.primaryContactId?.name ?? "-"}</td>
                  <td className="p-2">₹{deal.value.toLocaleString("en-IN")}</td>
                  <td className="p-2">{deal.stage}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}