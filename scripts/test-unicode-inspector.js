const fs = require("fs");
const path = require("path");
const vm = require("vm");

const appDir = path.join(__dirname, "..", "apps", "character-inspector");
const context = { window: {}, TextEncoder, console, Intl };
context.window = context;
vm.createContext(context);
for (const file of ["names.js", "characters.js", "unicode.js"]) {
  vm.runInContext(fs.readFileSync(path.join(appDir, file), "utf8"), context);
}

const api = context.UnicodeInspector;
const catalog = context.CHARACTER_CATALOG;
const failures = [];

function assert(condition, message) {
  if (!condition) {
    failures.push(message);
  }
}

assert(Array.isArray(catalog) && catalog.length > 200, "catalog should be rich");
const categories = new Set(catalog.map((entry) => entry.category));
for (const category of [
  "ASCII",
  "Arrows",
  "Math",
  "Currency",
  "Box Drawing",
  "Geometric Shapes",
  "Stars/Symbols",
  "Greek",
  "Punctuation",
  "Emoji",
]) {
  assert(categories.has(category), "missing category " + category);
}

const arrow = catalog.find((entry) => entry.char === "→");
assert(arrow, "catalog should include rightwards arrow");
const info = api.inspectCharacter("→", arrow);
assert(info.codePoint === "U+2192", "code point");
assert(info.decimal === "8594", "decimal");
assert(info.htmlEntity.includes("&#8594;"), "html decimal entity");
assert(info.htmlEntity.includes("&rarr;"), "named entity");
assert(info.utf8 === "E2 86 92", "utf-8 bytes");
assert(info.jsEscape === "\\u2192", "js escape");
assert(info.cssEscape === "\\2192", "css escape");
assert(info.nameCategory.includes("RIGHTWARDS ARROW"), "unicode name");

const emoji = api.inspectCharacter("😀", null);
assert(emoji.codePoint === "U+1F600", "emoji code point");
assert(emoji.jsEscape === "\\u{1F600}", "astral js escape");
assert(emoji.utf8 === "F0 9F 98 80", "emoji utf-8");

assert(api.matchesQuery(arrow, "arrow"), "search by name");
assert(api.matchesQuery(arrow, "2192"), "search by hex");
assert(api.matchesQuery(arrow, "u+2192"), "search by u+ hex");
assert(api.matchesQuery(arrow, "arrows"), "search by category");
assert(api.matchesQuery(arrow, "→"), "search by character");

const heart = catalog.find((entry) => entry.char === "❤");
assert(heart, "catalog should include heavy black heart");
assert(api.matchesQuery(heart, "❤️"), "search should match heart with emoji presentation");

assert(typeof api.segmentGraphemes === "function", "segmentGraphemes should exist");
assert(typeof api.pickInspectTarget === "function", "pickInspectTarget should exist");
const graphemes = typeof api.segmentGraphemes === "function"
  ? api.segmentGraphemes("A❤️👍🏽🇺🇸👨‍👩‍👧‍👦")
  : [];
assert(
  JSON.stringify(graphemes) === JSON.stringify(["A", "❤️", "👍🏽", "🇺🇸", "👨‍👩‍👧‍👦"]),
  "segment grapheme clusters: " + JSON.stringify(graphemes)
);

const pick = typeof api.pickInspectTarget === "function" ? api.pickInspectTarget : () => undefined;
assert(pick(" ") === " ", "paste space");
assert(pick("\t") === "\t", "paste tab");
assert(pick("❤️") === "❤️", "paste heart cluster");
assert(pick("👨‍👩‍👧‍👦") === "👨‍👩‍👧‍👦", "paste family cluster");
assert(pick("see 😀 please") === "😀", "paste mixed text inspects emoji");
assert(pick("1F600") == null, "hex queries are not treated as pasted symbols");

const heartSeq = api.inspectCharacter("❤️", heart);
assert(heartSeq.character === "❤️", "heart cluster character");
assert(heartSeq.copyCharacter === "❤️", "heart cluster copy value");
assert(heartSeq.codePoint === "U+2764 U+FE0F", "heart cluster code points");
assert(heartSeq.decimal === "10084 65039", "heart cluster decimals");
assert(heartSeq.utf8 === "E2 9D A4 EF B8 8F", "heart cluster utf-8");
assert(heartSeq.jsEscape === "\\u2764\\uFE0F", "heart cluster js escape");
assert(heartSeq.cssEscape === "\\2764\\FE0F", "heart cluster css escape");
assert(heartSeq.nameCategory.includes("HEAVY BLACK HEART"), "heart cluster base name");
assert(heartSeq.nameCategory.includes("VARIATION SELECTOR-16"), "heart cluster variation selector name");

const thumbs = api.inspectCharacter("👍🏽", null);
assert(thumbs.codePoint === "U+1F44D U+1F3FD", "thumbs up modifier code points");
assert(thumbs.utf8 === "F0 9F 91 8D F0 9F 8F BD", "thumbs up modifier utf-8");
assert(thumbs.nameCategory.includes("THUMBS UP SIGN"), "thumbs up name");
assert(thumbs.nameCategory.includes("EMOJI MODIFIER FITZPATRICK TYPE-4"), "thumbs up modifier name");

const flag = api.inspectCharacter("🇺🇸", null);
assert(flag.codePoint === "U+1F1FA U+1F1F8", "flag code points");
assert(flag.nameCategory.includes("REGIONAL INDICATOR SYMBOL LETTER U"), "flag first regional indicator");
assert(flag.nameCategory.includes("REGIONAL INDICATOR SYMBOL LETTER S"), "flag second regional indicator");

const family = api.inspectCharacter("👨‍👩‍👧‍👦", null);
assert(family.character === "👨‍👩‍👧‍👦", "family character");
assert(
  family.codePoint === "U+1F468 U+200D U+1F469 U+200D U+1F467 U+200D U+1F466",
  "family code points"
);
assert(family.nameCategory.includes("MAN"), "family includes man");
assert(family.nameCategory.includes("ZERO WIDTH JOINER"), "family includes zwj");
assert(family.nameCategory.includes("WOMAN"), "family includes woman");
assert(family.utf8.split(" ").length === 25, "family utf-8 byte count");

const clef = api.inspectCharacter("𝄞", null);
assert(clef.codePoint === "U+1D11E", "musical symbol code point");
assert(clef.nameCategory.includes("MUSICAL SYMBOL G CLEF"), "astral musical name");

const boldA = api.inspectCharacter("𝐀", null);
assert(boldA.nameCategory.includes("MATHEMATICAL BOLD CAPITAL A"), "astral math alphanumeric name");

const hira = api.inspectCharacter("あ", null);
assert(hira.nameCategory.includes("HIRAGANA LETTER A"), "hiragana name");

const gothic = api.inspectCharacter("𐍈", null);
assert(gothic.nameCategory.includes("GOTHIC LETTER HWAIR"), "gothic astral name");

const space = api.inspectCharacter(" ", catalog.find((entry) => entry.char === " "));
assert(space.codePoint === "U+0020", "space code point");
assert(space.character === "␠ (space)", "space display");

const tab = api.inspectCharacter("\t", null);
assert(tab.codePoint === "U+0009", "tab code point");
assert(tab.character === "\\t (tab)", "tab display");
assert(tab.copyCharacter === "\t", "tab copy value");
assert(tab.nameCategory.includes("CHARACTER TABULATION"), "tab name");

if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}

console.log("unicode inspector tests passed:", catalog.length, "catalog entries");
