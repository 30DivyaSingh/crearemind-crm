import { apiRequest } from "./api";
import { getToken } from "./session";

export type Person = { _id: string; name: string; email?: string; phone?: string };

export type Deal = {
  _id: string;
  title: string;
  value: number;
  stage: string;
  companyId?: { _id: string; name: string } | null;
  contactIds: Person[];
  primaryContactId?: Person | null;
  expectedCloseDate?: string;
  closedAt?: string;
  lostReason?: string;
  stageHistory: { from?: string; to: string; changedAt: string }[];
};

export async function getDeal(id: string) {
  const result = await apiRequest<{ data: Deal }>(
    `/api/deals/${id}`,
    {},
    getToken() ?? undefined
  );
  return result.data;
}
export async function getDeals() {
  const result = await apiRequest<{ data: Deal[] }>(
    "/api/deals",
    {},
    getToken() ?? undefined
  );
  return result.data;
}