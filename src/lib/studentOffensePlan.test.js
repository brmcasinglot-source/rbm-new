import { describe, expect, it } from "vitest";
import {
  createEmptyPlanItem,
  INTERVENTION_PLAN_FIELDS,
  parseInterventionPlan,
} from "./studentOffensePlan";

describe("student intervention plan helpers", () => {
  it("creates an item containing every intervention field", () => {
    const item = createEmptyPlanItem();
    expect(Object.keys(item)).toEqual(INTERVENTION_PLAN_FIELDS.map((field) => field.key));
    expect(Object.values(item).every((value) => value === "")).toBe(true);
  });

  it("parses labeled plan items and all fields", () => {
    const text = [
      "Learner Rights and Protection Intervention Plan",
      "Plan item 1",
      "Objective: Improve attendance",
      "Intervention strategy: Weekly counseling",
      "Time frame: 30 days",
      "Persons involved: Counselor and adviser",
      "Resources needed: Guidance office",
      "Expected outcome: Regular attendance",
      "Plan item 2",
      "Objective: Resolve conflict",
    ].join("\n");

    expect(parseInterventionPlan(text)).toEqual([
      {
        objective: "Improve attendance",
        strategy: "Weekly counseling",
        timeFrame: "30 days",
        personsInvolved: "Counselor and adviser",
        resourcesNeeded: "Guidance office",
        expectedOutcome: "Regular attendance",
      },
      {
        objective: "Resolve conflict",
        strategy: "",
        timeFrame: "",
        personsInvolved: "",
        resourcesNeeded: "",
        expectedOutcome: "",
      },
    ]);
  });

  it("supports continuation lines and ignores unstructured text", () => {
    const text = "Objective: Start support\nContinue with weekly check-ins";
    expect(parseInterventionPlan(text)[0].objective).toBe("Start support\nContinue with weekly check-ins");
    expect(parseInterventionPlan("Plain notes only")).toEqual([]);
  });
});
