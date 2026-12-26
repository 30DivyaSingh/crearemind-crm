"use client";

import { useEffect, useState } from "react";
import Card from "@/components/ui/Card";
import Button from "@/components/ui/Button";
import StateMessage from "@/components/ui/StateMessage";
import BarChart from "@/components/dashboard/BarChart";
import RecentActivities from "@/components/dashboard/RecentActivities";
import { getCrmCounts } from "@/services/dashboard";
import type { CrmCounts } from "@/services/dashboard";
import {
  sampleStats,
  dealsByStage,
  monthlySales,
  wonVsLost,
} from "@/services/sampleData";

export default function Home() {
  const [counts, setCounts] = useState<CrmCounts | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    getCrmCounts()
      .then((result) => {
        if (cancelled) return;
        setCounts(result);
        setError("");
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Could not load dashboard data.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [attempt]);

  function handleRetry() {
    setLoading(true);
    setError("");
    setAttempt((value) => value + 1);
  }

  const cards = [
    { title: "Total Leads", value: counts?.totalLeads ?? "-" },
    { title: "Total Contacts", value: counts?.totalContacts ?? "-" },
    { title: "Total Companies", value: counts?.totalCompanies ?? "-" },
    { title: "Total Deals (sample)", value: sampleStats.totalDeals },
    { title: "Won Deals (sample)", value: sampleStats.wonDeals },
    {
      title: "Sales Value (sample)",
      value: `₹${sampleStats.salesValue.toLocaleString("en-IN")}`,
    },
    { title: "Pending Tasks (sample)", value: sampleStats.pendingTasks },
    { title: "Overdue Tasks (sample)", value: sampleStats.overdueTasks },
  ];

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold">Dashboard</h2>
      <p className="mb-4 text-sm opacity-70">
        Leads, contacts and companies show live data. Items marked (sample) are
        temporary sample data.
      </p>

      {loading && <StateMessage message="Loading dashboard data..." />}

      {error && (
        <div role="alert" className="mb-4 rounded border p-4">
          <p className="mb-2 text-red-700">{error}</p>
          <Button onClick={handleRetry}>Retry</Button>
        </div>
      )}

      <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.title} title={card.title} value={card.value} />
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <BarChart title="Leads by Status" data={counts?.leadsByStatus ?? []} />
        <BarChart title="Deals by Stage (sample)" data={dealsByStage} />
        <BarChart title="Monthly Sales (sample)" data={monthlySales} />
        <BarChart title="Won vs Lost (sample)" data={wonVsLost} />
      </div>

      <RecentActivities />
    </div>
  );
}