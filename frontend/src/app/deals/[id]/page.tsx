"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import StateMessage from "@/components/ui/StateMessage";
import { getDeal } from "@/services/deals";
import type { Deal } from "@/services/deals";

const formatDate = (value?: string) =>
  value
    ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
    : "-";

export default function DealDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [deal, setDeal] = useState<Deal | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    getDeal(id)
      .then((result) => {
        if (!cancelled) setDeal(result);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load the deal.");
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (error) return <p role="alert" className="p-6 text-red-700">{error}</p>;
  if (!deal) return <div className="p-6"><StateMessage message="Loading deal..." /></div>;

  const rows = [
    ["Value", `₹${deal.value.toLocaleString("en-IN")}`],
    ["Stage", deal.stage],
    ["Company", deal.companyId?.name ?? "-"],
    ["Primary contact", deal.primaryContactId?.name ?? "-"],
    ["Contacts", deal.contactIds.map((c) => c.name).join(", ") || "-"],
    ["Expected close", formatDate(deal.expectedCloseDate)],
    ["Closed on", formatDate(deal.closedAt)],
    ["Lost reason", deal.lostReason || "-"],
  ];

  return (
    <div className="max-w-2xl p-6">
      <h2 className="mb-4 text-2xl font-bold">{deal.title}</h2>

      <dl className="rounded-lg border p-4">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 border-b py-2">
            <dt className="opacity-70">{label}</dt>
            <dd className="text-right">{value}</dd>
          </div>
        ))}
      </dl>

      <h3 className="mb-2 mt-6 font-semibold">Stage history</h3>
      {deal.stageHistory.length === 0 ? (
        <StateMessage message="No stage changes yet" />
      ) : (
        <ul>
          {deal.stageHistory.map((h) => (
            <li key={h.changedAt} className="border-b py-2">
              {h.from ? `${h.from} → ` : ""}{h.to} ({formatDate(h.changedAt)})
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}