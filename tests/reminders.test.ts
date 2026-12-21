import { describe, expect, it } from "vitest";

import {
  buildIntervalSeconds,
  formatInterval,
  formatRelativeTime,
  getNextOccurrence,
  MAX_INTERVAL_SECONDS,
  MIN_INTERVAL_SECONDS,
} from "../lib/reminders";

describe("reminder intervals", () => {
  it("accepts custom minute, hour, and day intervals", () => {
    expect(buildIntervalSeconds(15, "minutes")).toBe(900);
    expect(buildIntervalSeconds(2, "hours")).toBe(7_200);
    expect(buildIntervalSeconds(7, "days")).toBe(MAX_INTERVAL_SECONDS);
  });

  it("rejects empty, fractional, and out-of-range intervals", () => {
    expect(buildIntervalSeconds(0, "hours")).toBeNull();
    expect(buildIntervalSeconds(1.5, "hours")).toBeNull();
    expect(buildIntervalSeconds(8, "days")).toBeNull();
    expect(MIN_INTERVAL_SECONDS).toBe(60);
  });

  it("formats common repeat intervals clearly", () => {
    expect(formatInterval(60)).toBe("Every minute");
    expect(formatInterval(1_800)).toBe("Every 30 minutes");
    expect(formatInterval(3_600)).toBe("Every hour");
    expect(formatInterval(86_400)).toBe("Every day");
    expect(formatInterval(172_800)).toBe("Every 2 days");
  });
});

describe("next reminder time", () => {
  const start = 1_000_000;
  const interval = 60;

  it("returns the first occurrence when it is still in the future", () => {
    expect(getNextOccurrence(start, interval, start)).toBe(start + 60_000);
  });

  it("advances to the next interval when the previous occurrence has passed", () => {
    expect(getNextOccurrence(start, interval, start + 60_000)).toBe(start + 120_000);
    expect(getNextOccurrence(start, interval, start + 121_000)).toBe(start + 180_000);
  });

  it("shows a concise relative time", () => {
    expect(formatRelativeTime(start + 60_000, start)).toBe("in 1 min");
    expect(formatRelativeTime(start + 3_600_000, start)).toBe("in 1 hr");
    expect(formatRelativeTime(start + 86_400_000, start)).toBe("tomorrow");
  });
});
