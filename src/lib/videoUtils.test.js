import { describe, expect, it } from "vitest";
import { getYouTubeThumbnail } from "./videoUtils";

describe("YouTube thumbnail helper", () => {
  it("supports youtube.com watch URLs", () => {
    expect(getYouTubeThumbnail("https://www.youtube.com/watch?v=dQw4w9WgXcQ"))
      .toBe("https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg");
  });

  it("supports youtu.be and embed URLs", () => {
    expect(getYouTubeThumbnail("https://youtu.be/dQw4w9WgXcQ")).toContain("/dQw4w9WgXcQ/");
    expect(getYouTubeThumbnail("https://youtube.com/embed/dQw4w9WgXcQ")).toContain("/dQw4w9WgXcQ/");
  });

  it("rejects invalid or non-YouTube URLs", () => {
    expect(getYouTubeThumbnail("")).toBe("");
    expect(getYouTubeThumbnail("not a url")).toBe("");
    expect(getYouTubeThumbnail("https://example.com/watch?v=dQw4w9WgXc")).toBe("");
  });
});
