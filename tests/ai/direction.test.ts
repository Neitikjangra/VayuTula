import { describe, expect, it } from 'vitest';
import { directionErrors, signedFacts, type SignedNumber } from '@/ai/direction';

/** Induction for the live test home: less breathed in, but more PM2.5 and CO₂ from grid power. */
const induction: SignedNumber[] = [
  { value: 302, better: true },
  { value: 16, better: false },
  { value: 17.8, better: false },
  { value: 123, better: false },
  { value: 3000, better: false },
];

describe('directionErrors() (found live: "16 g less PM2.5" for 16 g more)', () => {
  it('rejects "less" next to a number that is worse', () => {
    const text = 'Induction means 302 µg·h/m³ less over 24 h and 16 g less PM2.5 a month.';
    expect(directionErrors('answerText', text, induction)).toEqual([
      'answerText says 16 is better, but it is worse: write more, not less',
    ]);
  });

  it('accepts the right direction words in English', () => {
    const text =
      'Induction means 302 µg·h/m³ less over 24 h, but 16 g more PM2.5 and 17.8 kg more CO₂ a month; it costs ₹3,000 once and ₹123 a month more.';
    expect(directionErrors('answerText', text, induction)).toEqual([]);
  });

  it('checks Hindi direction words too', () => {
    expect(directionErrors('x', 'हर महीने 16 g कम PM2.5।', induction)).toHaveLength(1);
    expect(directionErrors('x', 'हर महीने 16 g ज़्यादा PM2.5।', induction)).toEqual([]);
  });

  it('rejects "saves" next to a cost', () => {
    expect(directionErrors('x', 'It saves ₹123 a month.', induction)).toHaveLength(1);
  });

  it('skips a number that appears with both signs (it cannot tell which one is meant)', () => {
    const both: SignedNumber[] = [
      { value: 4, better: true },
      { value: 4, better: false },
    ];
    expect(directionErrors('x', 'It is 4 g less.', both)).toEqual([]);
  });

  it('ignores numbers with no direction word after them', () => {
    expect(directionErrors('x', 'Run it 21:00–07:00 for 302.', induction)).toEqual([]);
  });
});

describe('signedFacts()', () => {
  it('spells the directions in Hindi for Hindi answers (found live: English words in Hindi)', () => {
    expect(signedFacts({ inhaledTotal: 302, pmG: -16, co2Kg: 0, rupees: 60 }, 'hi')).toEqual({
      breatheInNext24h: '302 µg·h/m³ कम',
      pm25EmittedPerMonth: '16 g ज़्यादा',
      co2EmittedPerMonth: 'कोई बदलाव नहीं',
      rupeesPerMonth: '₹60 की बचत',
    });
  });

  it('turns signed engine numbers into values with a direction for the model', () => {
    expect(signedFacts({ inhaledTotal: 302, pmG: -16, co2Kg: -17.8, rupees: -123 })).toEqual({
      breatheInNext24h: '302 µg·h/m³ less',
      pm25EmittedPerMonth: '16 g more',
      co2EmittedPerMonth: '17.8 kg more',
      rupeesPerMonth: 'costs ₹123 more',
    });
    expect(signedFacts({ inhaledTotal: 0, pmG: 0, co2Kg: 0, rupees: 60 })).toEqual({
      breatheInNext24h: 'no change',
      pm25EmittedPerMonth: 'no change',
      co2EmittedPerMonth: 'no change',
      rupeesPerMonth: 'saves ₹60',
    });
  });
});
