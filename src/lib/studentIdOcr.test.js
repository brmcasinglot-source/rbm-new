import { describe, expect, it } from "vitest";
import {
  cleanStudentName,
  isCasinglotNationalHighSchoolId,
  parseStudentIdText,
  studentNamesMatch,
} from "./studentIdOcr";

describe("student ID text helpers", () => {
  it("cleans separators and converts comma name format", () => {
    expect(cleanStudentName("Dela Cruz, Juan Miguel")).toBe("Juan Miguel Dela Cruz");
    expect(cleanStudentName("Name:  María  Jose")).not.toBe("");
  });

  it("recognizes the school name despite OCR typos", () => {
    expect(isCasinglotNationalHighSchoolId("CASINGLOT NATIONAL HIGH SCHOOL")).toBe(true);
    expect(isCasinglotNationalHighSchoolId("Casinglot National High Scholl")).toBe(true);
  });

  it("does not recognize unrelated school text", () => {
    expect(isCasinglotNationalHighSchoolId("Example National High School")).toBe(false);
  });

  it("parses a learner name, 12-digit LRN, grade, and section", () => {
    const result = parseStudentIdText([
      "CASINGLOT NATIONAL HIGH SCHOOL",
      "Learner's Name: Juan Miguel Dela Cruz",
      "LRN: 123456789012",
      "GRADE 8 - Mabini",
    ].join("\n"));
    expect(result).toEqual({
      name: "Juan Miguel Dela Cruz",
      lrn: "123456789012",
      grade: "Grade 8",
      section: "Mabini",
    });
  });

  it("matches names with initials and reordered tokens", () => {
    expect(studentNamesMatch("Juan Miguel Dela Cruz", "Dela Cruz, Juan M")).toBe(true);
    expect(studentNamesMatch("Juan Dela Cruz", "Maria Santos")).toBe(false);
  });
});
