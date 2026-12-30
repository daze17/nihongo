import type { Kana } from "@repo/schema";

import { type KanaTable, kanaFrom } from "./kana_table";

/** The 46 basic hiragana by gojūon row: [row, [char, romaji]...]. */
const table: KanaTable = [
  [
    "a",
    [
      ["あ", "a"],
      ["い", "i"],
      ["う", "u"],
      ["え", "e"],
      ["お", "o"],
    ],
  ],
  [
    "ka",
    [
      ["か", "ka"],
      ["き", "ki"],
      ["く", "ku"],
      ["け", "ke"],
      ["こ", "ko"],
    ],
  ],
  [
    "sa",
    [
      ["さ", "sa"],
      ["し", "shi"],
      ["す", "su"],
      ["せ", "se"],
      ["そ", "so"],
    ],
  ],
  [
    "ta",
    [
      ["た", "ta"],
      ["ち", "chi"],
      ["つ", "tsu"],
      ["て", "te"],
      ["と", "to"],
    ],
  ],
  [
    "na",
    [
      ["な", "na"],
      ["に", "ni"],
      ["ぬ", "nu"],
      ["ね", "ne"],
      ["の", "no"],
    ],
  ],
  [
    "ha",
    [
      ["は", "ha"],
      ["ひ", "hi"],
      ["ふ", "fu"],
      ["へ", "he"],
      ["ほ", "ho"],
    ],
  ],
  [
    "ma",
    [
      ["ま", "ma"],
      ["み", "mi"],
      ["む", "mu"],
      ["め", "me"],
      ["も", "mo"],
    ],
  ],
  [
    "ya",
    [
      ["や", "ya"],
      ["ゆ", "yu"],
      ["よ", "yo"],
    ],
  ],
  [
    "ra",
    [
      ["ら", "ra"],
      ["り", "ri"],
      ["る", "ru"],
      ["れ", "re"],
      ["ろ", "ro"],
    ],
  ],
  [
    "wa",
    [
      ["わ", "wa"],
      ["を", "wo"],
    ],
  ],
  ["n", [["ん", "n"]]],
];

/** Every basic hiragana, in gojūon order. */
export const hiragana: Kana[] = kanaFrom("hiragana", table);

/** First gojūon row. */
export const hiraganaRowA: Kana[] = hiragana.filter((k) => k.row === "a");
