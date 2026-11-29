// @vitest-environment jsdom
process.env.TZ = 'Asia/Kolkata';

import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { appConfig } from '@/config';
import { plugSchedules } from '@/engine/plugSchedule';
import { stuffyBedrooms } from '@/engine/stuffiness';
import { buildTimeline } from '@/engine/timeline';
import PlugSchedule from '@/ui/plan/PlugSchedule';
import StuffyRoom from '@/ui/plan/StuffyRoom';
import { START_ISO, constantForecast, oneRoomProfile, twoBhk } from '../fixtures/engine';

const profile = twoBhk();
const forecast = constantForecast(150);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('Clean air or a stuffy room (FR-19)', () => {
  it('shows the engine verdict and all three options for each bedroom', () => {
    render(<StuffyRoom lang="en" profile={profile} forecast={forecast} nowIso={START_ISO} />);
    const rooms = stuffyBedrooms(profile, buildTimeline(forecast, START_ISO), appConfig, 15);
    expect(rooms.length).toBeGreaterThan(0);
    for (const r of rooms) {
      expect(screen.getAllByText(new RegExp(`^${r.roomName}: `)).length).toBeGreaterThan(0);
      for (const o of r.options) {
        expect(
          screen.getAllByText(
            `Stuffy for ${o.stuffyHours} h · CO₂ peak ${o.peakPpm.toLocaleString('en-IN')} ppm`,
          ).length,
        ).toBeGreaterThan(0);
      }
    }
    expect(screen.getAllByText('Window ajar all night').length).toBe(rooms.length);
    expect(screen.getByRole('link', { name: /Persily and de Jonge/ })).toBeTruthy();
  });

  it('shows nothing when no bedroom is occupied', () => {
    const empty = oneRoomProfile({
      rooms: [{ ...oneRoomProfile().rooms[0]!, kind: 'living' }],
    });
    const { container } = render(
      <StuffyRoom lang="en" profile={empty} forecast={forecast} nowIso={START_ISO} />,
    );
    expect(container.innerHTML).toBe('');
  });
});

describe('Smart-plug schedule (FR-20)', () => {
  it('lists ON/OFF times and monthly cost, and copies a brand-neutral schedule', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    render(<PlugSchedule lang="en" profile={profile} />);
    const [plug] = plugSchedules(profile, appConfig);
    expect(screen.getByText(`${plug!.roomName}: on at 22:00, off at 07:00`)).toBeTruthy();
    expect(
      screen.getByText(`9 h a day, about ₹${plug!.rupeesPerMonth} a month in electricity`),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Copy schedule' }));
    expect(writeText).toHaveBeenCalledWith(
      `Smart plug schedule for the ${plug!.roomName} purifier: switch on at 22:00 and off at 07:00, every day.`,
    );
  });

  it('shows nothing without a purifier', () => {
    const { container } = render(<PlugSchedule lang="en" profile={oneRoomProfile()} />);
    expect(container.innerHTML).toBe('');
  });
});
