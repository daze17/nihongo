import { Kana } from "@repo/schema";
import { describe, expect, it } from "vitest";
import { hiragana, hiraganaRowA } from "./hiragana";
import { katakana } from "./katakana";

describe("hiragana content", () => {
  it("every entry matches the Kana schema", () => {
    for (const k of hiragana) expect(Kana.safeParse(k).success).toBe(true);
  });

  it("ids are unique", () => {
    const ids = hiragana.map((k) => k.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("katakana mirrors hiragana: same readings and rows, other characters", () => {
    expect(katakana).toHaveLength(46);
    for (const k of katakana) expect(Kana.safeParse(k).success).toBe(true);
    expect(katakana.map((k) => [k.romaji, k.row])).toEqual(
      hiragana.map((k) => [k.romaji, k.row]),
    );
    expect(katakana.map((k) => k.id)).toEqual(
      hiragana.map((k) => k.id.replace("hira-", "kata-")),
    );
    const all = [...hiragana, ...katakana].map((k) => k.char);
    expect(new Set(all).size).toBe(92);
  });

  it("has the 46 basic characters, row A first", () => {
    expect(hiragana).toHaveLength(46);
    expect(hiraganaRowA.map((k) => k.char).join("")).toBe("あいうえお");
  });
});
