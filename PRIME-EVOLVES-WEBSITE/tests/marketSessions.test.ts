import { describe, expect, it } from "vitest";
import {
  formatCountdown,
  getSessionStatus,
  MARKET_SESSIONS,
} from "../src/components/landing/marketSessions";

const at = (iso: string) => {
  const now = Date.parse(iso);
  return Object.fromEntries(
    Object.entries(MARKET_SESSIONS).map(([key, session]) => {
      const s = getSessionStatus(session, now);
      return [key, s.open ? "open" : formatCountdown(s.opensIn)];
    }),
  );
};

describe("market session countdowns", () => {
  it("match the client example on a Sunday", () => {
    expect(at("2026-12-27T09:10:00Z")).toEqual({
      sydney: "12h 50m",
      tokyo: "14h 50m",
      london: "22h 50m",
      newYork: "1d 3h",
    });
  });

  it("show running sessions as open", () => {
    expect(at("2027-01-05T14:00:00Z")).toEqual({
      sydney: "8h 0m",
      tokyo: "10h 0m",
      london: "open",
      newYork: "open",
    });
  });

  it("skip the weekend and follow summer time", () => {
    // Friday evening; London opens 08:00 BST = 07:00 UTC, New York 08:00 EDT = 12:00 UTC
    expect(at("2026-07-10T22:00:00Z")).toMatchObject({
      london: "2d 9h",
      newYork: "2d 14h",
    });
    // The weekend in which London's clocks go forward (29 March 2026)
    expect(at("2026-03-28T07:00:00Z")).toMatchObject({ london: "2d 0h" });
  });

  it("count the last hour in minutes", () => {
    expect(at("2027-01-05T07:15:00Z").london).toBe("45m");
    expect(at("2027-01-05T07:59:30Z").london).toBe("1m");
  });
});
