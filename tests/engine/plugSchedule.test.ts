import { describe, expect, it } from 'vitest';
import { numberValue } from '@/domain';
import { plugSchedules } from '@/engine/plugSchedule';
import { handConfig, oneRoomProfile, twoBhk } from '../fixtures/engine';

const philips = handConfig.purifiers.find((p) => p.id === 'philips-ac1215')!;

describe('plugSchedules()', () => {
  it('gives ON/OFF hours, daily hours and monthly ₹ for each purifier (FR-20)', () => {
    const [plug, ...rest] = plugSchedules(twoBhk(), handConfig);
    expect(rest).toEqual([]);
    expect(plug).toMatchObject({ roomId: 'master', onHour: 22, offHour: 7, hours: 9 });
    // 9 h × W / 1000 × 30 days × ₹8/kWh (handConfig tariff).
    const watts = numberValue(philips.watts);
    expect(plug!.watts).toBe(watts);
    expect(plug!.kwhPerMonth).toBeCloseTo((9 * watts * 30) / 1000, 6);
    expect(plug!.rupeesPerMonth).toBe(Math.round(((9 * watts * 30) / 1000) * 8));
  });

  it('is empty when the home has no purifier', () => {
    expect(plugSchedules(oneRoomProfile(), handConfig)).toEqual([]);
  });
});
