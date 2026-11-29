import type { AppConfig } from '@/config';
import { numberValue, type Profile } from '@/domain';
import { purifierSlots } from './nudge';
import { purifierFor } from './scenario';
import { DAYS_PER_MONTH } from './usage';

/** FR-20: brand-neutral smart-plug times for one purifier, with what running it costs. */
export interface PlugSchedule {
  roomId: string;
  roomName: string;
  /** Local hour to switch the plug on. */
  onHour: number;
  /** Local hour to switch it off (may be the next day). */
  offHour: number;
  hours: number;
  watts: number;
  kwhPerMonth: number;
  /** Electricity only, whole rupees. */
  rupeesPerMonth: number;
}

/** One schedule per room with a purifier: the same hours as the purifier nudge (FR-16). */
export function plugSchedules(profile: Profile, cfg: AppConfig): PlugSchedule[] {
  const tariff = numberValue(cfg.tariffs.electricityPerKwh);
  return purifierSlots(profile).map((slot) => {
    const purifierId = profile.rooms.find((r) => r.id === slot.roomId)?.purifierId;
    const { watts } = purifierFor(purifierId ?? 'unknown', cfg);
    const kwhPerMonth = ((slot.hours * watts) / 1000) * DAYS_PER_MONTH;
    return {
      roomId: slot.roomId,
      roomName: slot.roomName,
      onHour: slot.range.fromHour,
      offHour: slot.range.toHour % 24,
      hours: slot.hours,
      watts,
      kwhPerMonth,
      rupeesPerMonth: Math.round(kwhPerMonth * tariff),
    };
  });
}
