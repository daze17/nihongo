import type { Kana, Word } from "@repo/schema";

import { hiragana } from "./hiragana";
import { katakana } from "./katakana";

/** [word, Mongolian, English]. Only words written with the 46 basic kana. */
type Entry = [string, string, string];

const hiraganaEntries: Entry[] = [
  ["あい", "хайр", "love"],
  ["いえ", "гэр", "house"],
  ["うえ", "дээр", "above"],
  ["あお", "цэнхэр", "blue"],
  ["あか", "улаан", "red"],
  ["かお", "нүүр", "face"],
  ["いけ", "цөөрөм", "pond"],
  ["えき", "буудал, өртөө", "station"],
  ["あき", "намар", "autumn"],
  ["かく", "бичих", "to write"],
  ["きく", "сонсох", "to listen"],
  ["こえ", "дуу хоолой", "voice"],
  ["おおきい", "том", "big"],
  ["すし", "суши", "sushi"],
  ["あさ", "өглөө", "morning"],
  ["いす", "сандал", "chair"],
  ["うし", "үхэр", "cow"],
  ["かさ", "шүхэр", "umbrella"],
  ["くち", "ам", "mouth"],
  ["つくえ", "ширээ", "desk"],
  ["そと", "гадаа", "outside"],
  ["ちかてつ", "метро", "subway"],
  ["たかい", "үнэтэй, өндөр", "expensive, tall"],
  ["おいしい", "амттай", "tasty"],
  ["せかい", "дэлхий", "world"],
  ["とけい", "цаг", "clock"],
  ["あした", "маргааш", "tomorrow"],
  ["くつ", "гутал", "shoes"],
  ["さけ", "сакэ", "sake"],
  ["いぬ", "нохой", "dog"],
  ["ねこ", "муур", "cat"],
  ["はな", "цэцэг", "flower"],
  ["ひと", "хүн", "person"],
  ["ふね", "усан онгоц", "ship"],
  ["ほし", "од", "star"],
  ["なつ", "зун", "summer"],
  ["にく", "мах", "meat"],
  ["おかね", "мөнгө", "money"],
  ["はし", "савх", "chopsticks"],
  ["さかな", "загас", "fish"],
  ["なに", "юу", "what"],
  ["ぬの", "даавуу", "cloth"],
  ["やま", "уул", "mountain"],
  ["みみ", "чих", "ear"],
  ["むし", "шавж", "insect"],
  ["もも", "тоор", "peach"],
  ["ゆき", "цас", "snow"],
  ["よむ", "унших", "to read"],
  ["なまえ", "нэр", "name"],
  ["やすい", "хямд", "cheap"],
  ["うみ", "далай", "sea"],
  ["くも", "үүл", "cloud"],
  ["ふゆ", "өвөл", "winter"],
  ["のみもの", "ундаа", "a drink"],
  ["みせ", "дэлгүүр", "shop"],
  ["まち", "хот", "town"],
  ["くるま", "машин", "car"],
  ["さくら", "сакура", "cherry blossom"],
  ["そら", "тэнгэр", "sky"],
  ["はる", "хавар", "spring"],
  ["よる", "шөнө", "night"],
  ["わたし", "би", "I"],
  ["にほん", "Япон", "Japan"],
  ["ほん", "ном", "book"],
  ["せんせい", "багш", "teacher"],
  ["てんき", "цаг агаар", "weather"],
  ["みかん", "мандарин", "mandarin orange"],
  ["れきし", "түүх", "history"],
  ["しろ", "цагаан", "white"],
  ["くろい", "хар", "black"],
  ["ろく", "зургаа", "six"],
  ["かわ", "гол", "river"],
];

const katakanaEntries: Entry[] = [
  ["エア", "агаар", "air"],
  ["ココア", "какао ундаа", "cocoa"],
  ["カカオ", "какао", "cacao"],
  ["キス", "үнсэлт", "kiss"],
  ["アイス", "зайрмаг", "ice cream"],
  ["スイス", "Швейцарь", "Switzerland"],
  ["テスト", "шалгалт", "test"],
  ["コスト", "зардал", "cost"],
  ["タコス", "тако", "tacos"],
  ["アウト", "аут", "out"],
  ["ナイフ", "хутга", "knife"],
  ["ネクタイ", "зангиа", "necktie"],
  ["ヒント", "сэжүүр", "hint"],
  ["ソフト", "програм хангамж", "software"],
  ["テニス", "теннис", "tennis"],
  ["ツナ", "туна загас", "tuna"],
  ["ヘア", "үс", "hair"],
  ["トマト", "улаан лооль", "tomato"],
  ["カメラ", "камер", "camera"],
  ["ミルク", "сүү", "milk"],
  ["メモ", "тэмдэглэл", "memo"],
  ["ハム", "хиам", "ham"],
  ["マスク", "маск", "mask"],
  ["シネマ", "кино театр", "cinema"],
  ["タイヤ", "дугуй", "tire"],
  ["アメリカ", "Америк", "America"],
  ["ホテル", "зочид буудал", "hotel"],
  ["フランス", "Франц", "France"],
  ["ロシア", "Орос", "Russia"],
  ["イタリア", "Итали", "Italy"],
  ["メロン", "амтат гуа", "melon"],
  ["ワイン", "дарс", "wine"],
  ["クラス", "анги", "class"],
  ["トイレ", "бие засах газар", "toilet"],
  ["レストラン", "ресторан", "restaurant"],
  ["ライオン", "арслан", "lion"],
  ["ケニア", "Кени", "Kenya"],
  ["タオル", "алчуур", "towel"],
  ["コアラ", "коала", "koala"],
  ["セロリ", "сельдерей", "celery"],
  ["ウイルス", "вирус", "virus"],
  ["エアコン", "агааржуулагч", "air conditioner"],
  ["オムレツ", "омлет", "omelette"],
  ["キウイ", "киви", "kiwi"],
  ["チキン", "тахианы мах", "chicken"],
  ["サイン", "гарын үсэг", "signature"],
];

/** Ids and romaji come from the characters, so they cannot drift apart. */
const wordsFrom = (prefix: string, kana: Kana[], entries: Entry[]): Word[] => {
  const byChar = new Map(kana.map((k) => [k.char, k]));
  return entries.map(([word, mn, en]) => {
    const items = [...word].map((char) => {
      const item = byChar.get(char);
      if (!item) throw new Error(`${word}: ${char} is not a basic kana`);
      return item;
    });
    const romaji = items.map((k) => k.romaji).join("");
    return {
      id: `word-${prefix}-${romaji}`,
      kana: word,
      romaji,
      meaning: { mn, en },
      itemIds: items.map((k) => k.id),
    };
  });
};

export const hiraganaWords = wordsFrom("hira", hiragana, hiraganaEntries);
export const katakanaWords = wordsFrom("kata", katakana, katakanaEntries);

/** Every word the course uses for reading practice. */
export const words: Word[] = [...hiraganaWords, ...katakanaWords];
