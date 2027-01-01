import type { LocalizedText } from "@repo/schema";

/**
 * One line per character that ties its shape to its sound, by kana id.
 * Drafts: correct the wording here, nothing else depends on it.
 */
export const mnemonics: Record<string, LocalizedText> = {
  "hira-a": {
    mn: "«А» гэж ангайсан ам: дээрээ загалмай, доороо дугуй.",
    en: 'A cross over an open mouth saying "ah".',
  },
  "hira-i": {
    mn: "Зэрэгцэн зогссон хоёр хүн «ий» гэж инээнэ.",
    en: 'Two people side by side grinning "ee".',
  },
  "hira-u": {
    mn: "Дээрээ малгайтай, «у» гэж бөхийсөн нуруу.",
    en: 'A bent back under a small hat: "oo".',
  },
  "hira-e": {
    mn: "Малгайтай хүн «э?» гэж гайхан алхаж байна.",
    en: 'A person with a hat walking and asking "eh?".',
  },
  "hira-o": {
    mn: "あ-тай төстэй, гэхдээ баруун дээрээ цэгтэй: «о».",
    en: 'Looks like あ but with a dot at the top right: "oh".',
  },
  "hira-ka": {
    mn: "Хутгаар зүсэхэд оч үсэрч байна: «ка».",
    en: 'A blade cutting, with a spark beside it: "ka".',
  },
  "hira-ki": {
    mn: "Хоёр шүдтэй түлхүүр (key): «ки».",
    en: 'A key with two teeth: "ki".',
  },
  "hira-ku": {
    mn: "«Ку-ку» гэж дуугарах шувууны хошуу.",
    en: 'A bird\'s open beak calling "ku-ku".',
  },
  "hira-ke": {
    mn: "Хаалга ба түүний бариул: «кэ».",
    en: 'A door with its handle: "ke".',
  },
  "hira-ko": {
    mn: "Дээр, доор хоёр богино зураас: «ко».",
    en: 'Two short lines, top and bottom: "ko".',
  },
  "hira-sa": {
    mn: "き-ээс нэг зураас дутуу: «са».",
    en: 'き with one line fewer: "sa".',
  },
  "hira-shi": {
    mn: "Загасны дэгээ: чимээгүй хүлээ, «ши».",
    en: 'A fishing hook: wait quietly, "shh".',
  },
  "hira-su": {
    mn: "Дундаа гогцоотой шулуун мод: «су».",
    en: 'A straight stick with a loop in the middle: "su".',
  },
  "hira-se": {
    mn: "Суудал дээр суусан хүн: «сэ».",
    en: 'A person sitting on a seat: "se".',
  },
  "hira-so": {
    mn: "Нэг амьсгаагаар зурсан зиг заг: «со».",
    en: 'One zigzag stroke: "so".',
  },
  "hira-ta": {
    mn: "Зүүн талд t үсэг, баруун талд こ: «та».",
    en: 'A "t" on the left and こ on the right: "ta".',
  },
  "hira-chi": {
    mn: "さ-г толинд харсан мэт: «чи».",
    en: 'Like さ seen in a mirror: "chi".',
  },
  "hira-tsu": {
    mn: "Цунамигийн давалгаа: «цу».",
    en: 'A tsunami wave: "tsu".',
  },
  "hira-te": {
    mn: "Ширээний тавцан, нэг муруй хөл: «тэ».",
    en: 'A table top with one curved leg: "te".',
  },
  "hira-to": {
    mn: "Хөлийн хуруунд өргөс зоогдсон: «то».",
    en: 'A toe with a thorn in it: "to".',
  },
  "hira-na": {
    mn: "Загалмай, цэг, гогцоо гурав: «на».",
    en: 'A cross, a dot and a loop: "na".',
  },
  "hira-ni": {
    mn: "Босоо зураас ба こ: «ни».",
    en: 'An upright line and こ: "ni".',
  },
  "hira-nu": {
    mn: "Сүүлээ гогцоолсон нохой: «ну». Гогцоо нь め-ээс ялгана.",
    en: 'A dog with a looped tail: "nu". The loop tells it from め.',
  },
  "hira-ne": {
    mn: "Сүүлээ гогцоолсон муур (нэко): «нэ».",
    en: 'A cat (neko) with a curled tail: "ne".',
  },
  "hira-no": {
    mn: "Нэг дугуй эргэлт: «но».",
    en: 'One round swirl: "no".',
  },
  "hira-ha": {
    mn: "け дээр гогцоо нэмсэн: «ха».",
    en: 'け with a loop added: "ha".',
  },
  "hira-hi": {
    mn: "Инээмсэглэсэн ам: «хи-хи».",
    en: 'A wide smile: "hee-hee".',
  },
  "hira-fu": {
    mn: "Фүжи уул, оройдоо үүлтэй: «фу».",
    en: 'Mount Fuji with a cloud on top: "fu".',
  },
  "hira-he": {
    mn: "Намхан уулын орой: «хэ».",
    en: 'A low mountain peak: "he".',
  },
  "hira-ho": {
    mn: "は дээр нэг хөндлөн зураас нэмсэн: «хо».",
    en: 'は with one more line on top: "ho".',
  },
  "hira-ma": {
    mn: "Хоёр хөндлөн зураас, доороо гогцоо: «ма».",
    en: 'Two bars and a loop below: "ma".',
  },
  "hira-mi": {
    mn: "21 гэсэн тоо шиг: «ми».",
    en: 'Looks like the number 21: "mi".',
  },
  "hira-mu": {
    mn: "«Мөө» гэж мөөрөх үнээний нүүр: «му».",
    en: 'A cow\'s face going "moo": "mu".',
  },
  "hira-me": {
    mn: "Нүд (мэ): гогцоогүй ぬ.",
    en: "An eye (me): ぬ without the loop.",
  },
  "hira-mo": {
    mn: "Хоёр хөндлөн зураастай загасны дэгээ: «мо».",
    en: 'A fishing hook with two bars: "mo".',
  },
  "hira-ya": {
    mn: "Сарлагийн эвэр: «я».",
    en: 'A yak\'s horns: "ya".',
  },
  "hira-yu": {
    mn: "Дугуй биетэй загас: «юү».",
    en: 'A fish with a round body: "yu".',
  },
  "hira-yo": {
    mn: "«Ё!» гэж гараа өргөсөн хүн.",
    en: 'Someone raising a hand: "yo!".',
  },
  "hira-ra": {
    mn: "Дээрээ цэгтэй 5: «ра».",
    en: 'A 5 with a dot on top: "ra".',
  },
  "hira-ri": {
    mn: "Хоёр урт зураас, い-ээс өндөр: «ри».",
    en: 'Two long strokes, taller than い: "ri".',
  },
  "hira-ru": {
    mn: "Сүүлдээ гогцоотой 3: «ру».",
    en: 'A 3 that ends in a loop: "ru".',
  },
  "hira-re": {
    mn: "ね шиг эхэлж, сүүл нь гадагш эргэнэ: «рэ».",
    en: 'Starts like ね but the tail kicks outward: "re".',
  },
  "hira-ro": {
    mn: "Гогцоогүй る: «ро».",
    en: 'る without the loop: "ro".',
  },
  "hira-wa": {
    mn: "ね шиг эхэлж, том задгай муруйгаар төгсөнө: «ва».",
    en: 'Starts like ね and ends in a big open curve: "wa".',
  },
  "hira-wo": {
    mn: "Зөвхөн «-г» нөхцөл болж хэрэглэгдэнэ, «о» гэж уншина.",
    en: 'Only used as the object particle; read "o".',
  },
  "hira-n": {
    mn: "Гараар бичсэн n үсэг шиг: «н».",
    en: 'Looks like a handwritten n: "n".',
  },
  "kata-a": {
    mn: "Сүхний ир: «а».",
    en: 'An axe blade: "a".',
  },
  "kata-i": {
    mn: "Налсан мод, түүний тулгуур: «и».",
    en: 'A leaning pole with a prop: "i".',
  },
  "kata-u": {
    mn: "う-гийн өнцөгтэй хэлбэр, дээрээ малгайтай.",
    en: "An angular う with its hat.",
  },
  "kata-e": {
    mn: "Том I үсэг шиг дам нуруу: «э».",
    en: 'A beam like a capital I: "e".',
  },
  "kata-o": {
    mn: "Загалмай дээр нэг ташуу зураас: «о».",
    en: 'A cross with one slanted stroke: "o".',
  },
  "kata-ka": {
    mn: "か-гийн цэггүй, өнцөгтэй хэлбэр.",
    en: "か without its dot, with sharp corners.",
  },
  "kata-ki": {
    mn: "き-ийн дээд хэсэг: хоёр хөндлөн, нэг босоо зураас.",
    en: "The top of き: two bars and one stroke.",
  },
  "kata-ku": {
    mn: "タ-гаас дотор зураасгүй нь: «ку».",
    en: 'タ without the inner line: "ku".',
  },
  "kata-ke": {
    mn: "Налсан K үсэг: «кэ».",
    en: 'A leaning K: "ke".',
  },
  "kata-ko": {
    mn: "Дөрвөлжингийн гурван тал: «ко».",
    en: 'Three sides of a square: "ko".',
  },
  "kata-sa": {
    mn: "Нэг хөндлөн, хоёр босоо зураас: «са».",
    en: 'One bar crossed by two strokes: "sa".',
  },
  "kata-shi": {
    mn: "Цэгүүд хажуу тийш, зураас доороос дээш: «ши». ツ-тай бүү андуур.",
    en: 'Dots stacked sideways, stroke swept upward: "shi". Don\'t mix it with ツ.',
  },
  "kata-su": {
    mn: "Гүйж буй хүний хөл: «су».",
    en: 'Running legs: "su".',
  },
  "kata-se": {
    mn: "せ-гийн өнцөгтэй хэлбэр.",
    en: "An angular せ.",
  },
  "kata-so": {
    mn: "Нэг цэг, зураас дээрээс доош: «со». ン-тэй бүү андуур.",
    en: 'One dot, stroke pulled downward: "so". Don\'t mix it with ン.',
  },
  "kata-ta": {
    mn: "ク дотор нэг зураас нэмсэн: «та».",
    en: 'ク with a line inside: "ta".',
  },
  "kata-chi": {
    mn: "千 (мянга) гэсэн ханз шиг: «чи».",
    en: 'Looks like 千 (thousand): "chi".',
  },
  "kata-tsu": {
    mn: "Цэгүүд дээрээ, зураас дээрээс доош: «цу». シ-тэй бүү андуур.",
    en: 'Dots on top, stroke pulled downward: "tsu". Don\'t mix it with シ.',
  },
  "kata-te": {
    mn: "Хоёр хөндлөн зураас, доороо хөл: «тэ».",
    en: 'Two bars and a leg: "te".',
  },
  "kata-to": {
    mn: "Босоо мод, нэг мөчир: «то».",
    en: 'A post with one branch: "to".',
  },
  "kata-na": {
    mn: "Энгийн загалмай: «на».",
    en: 'A plain cross: "na".',
  },
  "kata-ni": {
    mn: "Хоёр хөндлөн зураас, 二 (хоёр) шиг: «ни».",
    en: 'Two bars, like 二 (two): "ni".',
  },
  "kata-nu": {
    mn: "ス дээр нэг зураас нэмсэн: «ну».",
    en: 'ス with a stroke through it: "nu".',
  },
  "kata-ne": {
    mn: "Дээрээ цэгтэй, гурван мөчиртэй мод: «нэ».",
    en: 'A dot over a tree with three branches: "ne".',
  },
  "kata-no": {
    mn: "Ганц ташуу зураас: «но».",
    en: 'A single slash: "no".',
  },
  "kata-ha": {
    mn: "Хоёр тийш салсан зураас, 八 (найм) шиг: «ха».",
    en: 'Two strokes spreading apart, like 八 (eight): "ha".',
  },
  "kata-hi": {
    mn: "Хажуугаас харсан суугаа хүн: «хи».",
    en: 'A seated person seen from the side: "hi".',
  },
  "kata-fu": {
    mn: "ワ-гийн зүүн зураасгүй нь: «фу».",
    en: 'ワ without the left stroke: "fu".',
  },
  "kata-he": {
    mn: "へ-тэй бараг адил уулын орой.",
    en: "Almost the same peak as へ.",
  },
  "kata-ho": {
    mn: "Загалмай, хоёр талдаа цэгтэй: «хо».",
    en: 'A cross with a dot on each side: "ho".',
  },
  "kata-ma": {
    mn: "Доошоо харсан өнцөг, нэг цэг: «ма».",
    en: 'An angle pointing down with a tick: "ma".',
  },
  "kata-mi": {
    mn: "Гурван ташуу зураас: «ми».",
    en: 'Three slanted dashes: "mi".',
  },
  "kata-mu": {
    mn: "Гурвалжны өнцөг ба цэг: «му».",
    en: 'A triangle corner and a dot: "mu".',
  },
  "kata-me": {
    mn: "X шиг огтлолцсон хоёр зураас: «мэ».",
    en: 'Two strokes crossing like an X: "me".',
  },
  "kata-mo": {
    mn: "も-гийн өнцөгтэй хэлбэр.",
    en: "An angular も.",
  },
  "kata-ya": {
    mn: "や-гийн өнцөгтэй хэлбэр.",
    en: "An angular や.",
  },
  "kata-yu": {
    mn: "コ-гийн доод зураас нь урт: «юү».",
    en: 'コ with a long bottom line: "yu".',
  },
  "kata-yo": {
    mn: "Зүүн тийш харсан E үсэг: «ё».",
    en: 'A backwards E: "yo".',
  },
  "kata-ra": {
    mn: "フ дээр нэг хөндлөн зураас: «ра».",
    en: 'フ with a bar on top: "ra".',
  },
  "kata-ri": {
    mn: "り-тэй бараг адил хоёр босоо зураас.",
    en: "Nearly the same two strokes as り.",
  },
  "kata-ru": {
    mn: "Хоёр хөл, баруун нь дээш эргэсэн: «ру».",
    en: 'Two legs, the right one kicking up: "ru".',
  },
  "kata-re": {
    mn: "ル-гийн баруун тал ганцаараа: «рэ».",
    en: 'Only the right half of ル: "re".',
  },
  "kata-ro": {
    mn: "Дөрвөлжин ам: «ро».",
    en: 'A square mouth: "ro".',
  },
  "kata-wa": {
    mn: "ウ-гийн дээд зураасгүй нь: «ва».",
    en: 'ウ without the tick on top: "wa".',
  },
  "kata-wo": {
    mn: "Маш ховор хэрэглэнэ, «о» гэж уншина.",
    en: 'Rarely used; read "o".',
  },
  "kata-n": {
    mn: "Нэг цэг, зураас доороос дээш: «н». ソ-тэй бүү андуур.",
    en: 'One dot, stroke swept upward: "n". Don\'t mix it with ソ.',
  },
};
