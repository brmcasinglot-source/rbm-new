import { describe, expect, it } from "vitest";
import { isValidConferenceTime } from "./conferenceTime";

describe("conference daytime time range", () => {
  it("allows times from 7:00 AM through 5:00 PM", () => {
    expect(isValidConferenceTime("07:00")).toBe(true);
    expect(isValidConferenceTime("17:00")).toBe(true);
  });

  it("rejects nighttime and malformed times", () => {
    expect(isValidConferenceTime("06:59")).toBe(false);
    expect(isValidConferenceTime("17:01")).toBe(false);
    expect(isValidConferenceTime("7:00")).toBe(false);
    expect(isValidConferenceTime("07:99")).toBe(false);
    expect(isValidConferenceTime("25:00")).toBe(false);
  });
});
