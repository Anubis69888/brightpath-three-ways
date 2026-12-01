import { describe, expect, it } from "vitest";
import { DEFAULT_TAGS, detectTopic, tagsFor, topicFor } from "./topic-tags";

describe("topic tags", () => {
  it("detects work questions", () => expect(detectTopic("หัวหน้าสั่งงานเพิ่มตลอด")?.key).toBe("work"));
  it("detects love questions", () => expect(detectTopic("แฟนไม่ตอบแชท")?.key).toBe("love"));
  it("falls back to default tags", () => expect(tagsFor("อะไรดี", [])).toEqual(DEFAULT_TAGS));
  it("keeps selected tags visible after topic changes", () => expect(tagsFor("แฟนงอน", ["งบจำกัด"])[0]).toBe("งบจำกัด"));
  it("uses the chosen scenario before typing", () => expect(topicFor("", "choice")?.key).toBe("decide"));
  it("typed text overrides the scenario", () => expect(topicFor("แฟนงอน", "choice")?.key).toBe("love"));
});
