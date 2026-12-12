import { describe, expect, it } from "vitest";
import { computePriority, exportAsCSV, getAnalyticsData } from "./store";

describe("report priority", () => {
  it("always gives resolved reports low priority", () => {
    expect(computePriority({ type: "physical", status: "Resolved", date: "2020-01-01" })).toBe("Low");
  });

  it("gives physical reports high priority", () => {
    expect(computePriority({ id: 1, type: "Physical", status: "Pending", date: new Date().toISOString() })).toBe("High");
  });

  it("raises priority for repeated recent reports from the same student", () => {
    const current = { id: 2, type: "verbal", status: "Pending", date: new Date().toISOString(), submittedBy: "Juan Cruz" };
    const prior = { id: 1, type: "social", status: "Under Investigation", date: new Date().toISOString(), submittedBy: "Juan Cruz" };
    expect(computePriority(current, [prior, current])).toBe("High");
  });

  it("uses low priority for reports older than 14 days", () => {
    expect(computePriority({ type: "social", status: "Pending", date: "2020-01-01" })).toBe("Low");
  });

  it("uses medium priority for recent social reports", () => {
    expect(computePriority({ type: "social", status: "Pending", date: new Date().toISOString() })).toBe("Medium");
  });
});

describe("analytics and CSV export", () => {
  const reports = [
    {
      id: 1, date: "2026-01-15", type: "physical", description: 'Push, "hit"',
      location: "Hallway", status: "Resolved", priority: "Low",
      isAnonymous: true, submittedBy: "Juan Cruz", submittedId: "123",
      adminNotes: "Handled", submittedAt: "2026-01-15T08:00:00Z", updatedAt: "",
    },
    {
      id: 2, date: "2026-02-15", type: "verbal", description: "Insult",
      location: "Classroom", status: "Pending", priority: "High",
      isAnonymous: false, submittedBy: "Maria Santos", submittedId: "456",
      adminNotes: "", submittedAt: "2026-02-15T08:00:00Z", updatedAt: "",
    },
  ];

  it("calculates report totals and statuses", () => {
    const data = getAnalyticsData(reports);
    expect(data.totalReports).toBe(2);
    expect(data.resolvedReports).toBe(1);
    expect(data.pendingReports).toBe(1);
    expect(data.byType).toEqual({ physical: 1, verbal: 1 });
  });

  it("hides identity fields for anonymous reports", () => {
    const data = getAnalyticsData(reports);
    expect(data.reports[0]).toMatchObject({ submittedBy: "Anonymous", submittedId: "—" });
  });

  it("exports valid header and escaped description values", () => {
    const csv = exportAsCSV(reports);
    expect(csv.startsWith("ID,Date,Type,Description")).toBe(true);
    expect(csv).toContain('"Push, ""hit"""');
  });
});
