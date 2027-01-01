import { Kana, Word } from "@repo/schema";
import { describe, expect, it } from "vitest";
import { kana } from "./course";
import { mnemonics } from "./mnemonics";
import { hiraganaWords, katakanaWords, words } from "./words";

describe("words and mnemonics", () => {
  it("every word matches the schema and has its own id", () => {
    for (const w of words) expect(Word.safeParse(w).success, w.kana).toBe(true);
    expect(new Set(words.map((w) => w.id)).size).toBe(words.length);
    expect(hiraganaWords.length).toBeGreaterThanOrEqual(60);
    expect(katakanaWords.length).toBeGreaterThanOrEqual(40);
  });

  it("a word is spelled by its items, all of one script", () => {
    const byId = new Map(kana.map((k) => [k.id, k]));
    for (const w of words) {
      const items = w.itemIds.map((id) => byId.get(id));
      expect(items.map((k) => k?.char).join(""), w.id).toBe(w.kana);
      expect(items.map((k) => k?.romaji).join("")).toBe(w.romaji);
      expect(new Set(items.map((k) => k?.script)).size).toBe(1);
    }
  });

  it("all 92 characters carry a mnemonic in both languages", () => {
    expect(Object.keys(mnemonics).sort()).toEqual(kana.map((k) => k.id).sort());
    for (const k of kana) {
      expect(Kana.safeParse(k).success, k.id).toBe(true);
      expect(k.mnemonic?.mn.length, k.id).toBeGreaterThan(5);
      expect(k.mnemonic?.en.length, k.id).toBeGreaterThan(5);
    }
  });
});
