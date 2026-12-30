import type { Kana } from "@repo/schema";

import { type KanaTable, kanaFrom } from "./kana_table";

/** The 46 basic katakana by gojūon row: [row, [char, romaji]...]. */
const table: KanaTable = [
  [
    "a",
    [
      ["ア", "a"],
      ["イ", "i"],
      ["ウ", "u"],
      ["エ", "e"],
      ["オ", "o"],
    ],
  ],
  [
    "ka",
    [
      ["カ", "ka"],
      ["キ", "ki"],
      ["ク", "ku"],
      ["ケ", "ke"],
      ["コ", "ko"],
    ],
  ],
  [
    "sa",
    [
      ["サ", "sa"],
      ["シ", "shi"],
      ["ス", "su"],
      ["セ", "se"],
      ["ソ", "so"],
    ],
  ],
  [
    "ta",
    [
      ["タ", "ta"],
      ["チ", "chi"],
      ["ツ", "tsu"],
      ["テ", "te"],
      ["ト", "to"],
    ],
  ],
  [
    "na",
    [
      ["ナ", "na"],
      ["ニ", "ni"],
      ["ヌ", "nu"],
      ["ネ", "ne"],
      ["ノ", "no"],
    ],
  ],
  [
    "ha",
    [
      ["ハ", "ha"],
      ["ヒ", "hi"],
      ["フ", "fu"],
      ["ヘ", "he"],
      ["ホ", "ho"],
    ],
  ],
  [
    "ma",
    [
      ["マ", "ma"],
      ["ミ", "mi"],
      ["ム", "mu"],
      ["メ", "me"],
      ["モ", "mo"],
    ],
  ],
  [
    "ya",
    [
      ["ヤ", "ya"],
      ["ユ", "yu"],
      ["ヨ", "yo"],
    ],
  ],
  [
    "ra",
    [
      ["ラ", "ra"],
      ["リ", "ri"],
      ["ル", "ru"],
      ["レ", "re"],
      ["ロ", "ro"],
    ],
  ],
  [
    "wa",
    [
      ["ワ", "wa"],
      ["ヲ", "wo"],
    ],
  ],
  ["n", [["ン", "n"]]],
];

/** Every basic katakana, in gojūon order. */
export const katakana: Kana[] = kanaFrom("katakana", table);
