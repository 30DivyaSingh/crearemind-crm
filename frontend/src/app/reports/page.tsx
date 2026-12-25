"use client";

import { useState } from "react";
import Button from "@/components/ui/Button";
import { downloadCsv } from "@/services/csv";
import { monthlySales, leadsByStatus, dealsByStage } from "@/services/sampleData";

const reports = {
  Sales: monthlySales,
  "Lead Conversion": leadsByStatus,
  Deals: dealsByStage,
  "Task Completion": [
    { label: "Completed", value: 15 },
    { label: "Pending", value: 7 },
  ],
};

type ReportName = keyof typeof reports;

export default function ReportsPage() {
  const [selected, setSelected] = useState<ReportName>("Sales");
  const rows = reports[selected];

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold">Reports</h2>
      <p className="mb-4 text-sm opacity-70">Temporary sample data</p>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <select
          aria-label="Report type"
          value={selected}
          onChange={(e) => setSelected(e.target.value as ReportName)}
          className="rounded border px-3 py-2"
        >
          {Object.keys(reports).map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
        <Button onClick={() => downloadCsv(`${selected}.csv`, rows)}>Export CSV</Button>
      </div>

      <table className="w-full max-w-xl border text-left">
        <thead>
          <tr className="border-b">
            <th className="p-2">Label</th>
            <th className="p-2">Value</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label} className="border-b">
              <td className="p-2">{row.label}</td>
              <td className="p-2">{row.value.toLocaleString("en-IN")}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}