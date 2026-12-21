import type { DashboardStats } from "@/types/dashboard";

// TEMPORARY sample data. Backend API aane par hata denge.
export const sampleStats: DashboardStats = {
  totalLeads: 25,
  totalContacts: 18,
  totalCompanies: 10,
  totalDeals: 12,
  wonDeals: 4,
  salesValue: 250000,
  pendingTasks: 7,
  overdueTasks: 2,
};
export const leadsByStatus = [
  { label: "New", value: 10 },
  { label: "Contacted", value: 8 },
  { label: "Qualified", value: 5 },
  { label: "Converted", value: 2 },
];

export const dealsByStage = [
  { label: "New", value: 2 },
  { label: "Qualified", value: 2 },
  { label: "Proposal", value: 1 },
  { label: "Won", value: 4 },
  { label: "Lost", value: 3 },
];

export const monthlySales = [
  { label: "Jul", value: 20000 },
  { label: "Aug", value: 30000 },
  { label: "Sep", value: 35000 },
  { label: "Oct", value: 45000 },
  { label: "Nov", value: 50000 },
  { label: "Dec", value: 70000 },
];

export const wonVsLost = [
  { label: "Won", value: 4 },
  { label: "Lost", value: 3 },
];
export const recentActivities = [
  { id: 1, text: "Call with ABC Technologies", date: "21 Dec" },
  { id: 2, text: "Proposal sent to XYZ Traders", date: "20 Dec" },
  { id: 3, text: "Meeting with PQR Solutions", date: "18 Dec" },
];