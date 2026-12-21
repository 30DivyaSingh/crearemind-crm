import Card from "@/components/ui/Card";
import BarChart from "@/components/dashboard/BarChart";
import RecentActivities from "@/components/dashboard/RecentActivities";
import {
  sampleStats,
  leadsByStatus,
  dealsByStage,
  monthlySales,
  wonVsLost,
} from "@/services/sampleData";
export default function Home() {
  const cards = [
    { title: "Total Leads", value: sampleStats.totalLeads },
    { title: "Total Contacts", value: sampleStats.totalContacts },
    { title: "Total Companies", value: sampleStats.totalCompanies },
    { title: "Total Deals", value: sampleStats.totalDeals },
    { title: "Won Deals", value: sampleStats.wonDeals },
    { title: "Sales Value", value: `₹${sampleStats.salesValue.toLocaleString("en-IN")}` },
    { title: "Pending Tasks", value: sampleStats.pendingTasks },
    { title: "Overdue Tasks", value: sampleStats.overdueTasks },
  ];

  return (
    <div className="p-6">
      <h2 className="text-2xl font-bold">Dashboard</h2>
      <p className="mb-4 text-sm opacity-70">Temporary sample data</p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <Card key={card.title} title={card.title} value={card.value} />
        ))}
      </div>
      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
  <BarChart title="Leads by Status" data={leadsByStatus} />
  <BarChart title="Deals by Stage" data={dealsByStage} />
  <BarChart title="Monthly Sales (₹)" data={monthlySales} />
  <BarChart title="Won vs Lost" data={wonVsLost} />
</div>
<RecentActivities />
    </div>
  );
}