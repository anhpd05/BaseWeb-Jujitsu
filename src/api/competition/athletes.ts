// competition · VĐV: hồ sơ gốc do BTC nhập dưới một CLB (VĐV không có tài khoản).
import { competition } from "@/api/gateway";
import type { Gender } from "@/types/domain";

/** An athlete's master record ("hồ sơ gốc") kept by BTC under a club, not an event registration. */
export type AthleteDTO = {
  id: number;
  unitId: number;
  unitName: string;
  fullName: string;
  gender: Gender;
  dob: string | null;
  cccd: string;
  /** Image URL, or a non-URL marker when the server has an image but no preview. */
  cccdFront: string | null;
  cccdBack: string | null;
  avatar: string | null;
  isActive: boolean;
  createdAt: string;
};

export type AthleteInput = Omit<AthleteDTO, "id" | "unitId" | "unitName" | "createdAt">;

/** Every club's athletes, or one club's when `unitId` is given. Newest first. */
export const listAthletes = (unitId?: number) => competition.get<AthleteDTO[]>("/athletes", { unitId });

/** Returns the athlete id. */
export const saveAthlete = (unitId: number, id: number | null, input: AthleteInput) =>
  id ? competition.put<number>(`/athletes/${id}`, input) : competition.post<number>(`/units/${unitId}/athletes`, input);

/** Refused (409) when the athlete has any registration: set it inactive instead. */
export const deleteAthlete = (id: number) => competition.del(`/athletes/${id}`);
