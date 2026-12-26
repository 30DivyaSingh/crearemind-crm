import { apiRequest } from "./api";
import { getToken } from "./session";

type ListResponse<T> = {
  success: boolean;
  message: string;
  data: T[];
};

const LEAD_STATUSES = ["New", "Contacted", "Qualified", "Converted"] as const;

type Lead = { _id: string; status: string };

export type CrmCounts = {
  totalLeads: number;
  totalContacts: number;
  totalCompanies: number;
  leadsByStatus: { label: string; value: number }[];
};

export async function getCrmCounts(): Promise<CrmCounts> {
  const token = getToken() ?? undefined;

  const [leads, contacts, companies] = await Promise.all([
    apiRequest<ListResponse<Lead>>("/api/leads", {}, token),
    apiRequest<ListResponse<unknown>>("/api/contacts", {}, token),
    apiRequest<ListResponse<unknown>>("/api/companies", {}, token),
  ]);

  return {
    totalLeads: leads.data.length,
    totalContacts: contacts.data.length,
    totalCompanies: companies.data.length,
    leadsByStatus: LEAD_STATUSES.map((status) => ({
      label: status,
      value: leads.data.filter((lead) => lead.status === status).length,
    })),
  };
}