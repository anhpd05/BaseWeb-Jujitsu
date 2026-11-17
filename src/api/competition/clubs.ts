// competition · CLB: dữ liệu đơn vị của VĐV (CLB không có tài khoản).
import { competition } from "@/api/gateway";

export type Club = {
  id: number;
  name: string;
  shortName: string;
  /** Optional contact email (not a login). Empty when unknown. */
  email: string;
  city: string;
  contactName: string;
  contactPhone: string;
  color: string;
  activeAthletes: number;
};

export type ClubInput = {
  name: string;
  shortName: string;
  city: string;
  contactName: string;
  contactPhone: string;
  email: string;
};

export const listClubs = () => competition.get<Club[]>("/units");

export const saveClub = (id: number | null, input: ClubInput) => (id ? competition.put(`/units/${id}`, input) : competition.post("/units", input));

/** Refused (409) while athlete or referee records still point at the club. */
export const deleteClub = (id: number) => competition.del(`/units/${id}`);
