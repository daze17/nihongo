import type { Kana, KanaScript } from "@repo/schema";

import { mnemonics } from "./mnemonics";

/** A kana table by gojūon row: [row, [char, romaji]...]. */
export type KanaTable = [string, [string, string][]][];

const prefix: Record<KanaScript, string> = {
  hiragana: "hira",
  katakana: "kata",
};

/** The table's characters as content items, in gojūon order. */
export const kanaFrom = (script: KanaScript, table: KanaTable): Kana[] =>
  table.flatMap(([row, chars]) =>
    chars.map(([char, romaji]): Kana => {
      const id = `${prefix[script]}-${romaji}`;
      return { id, char, romaji, script, row, mnemonic: mnemonics[id] };
    }),
  );
