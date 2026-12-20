const fs = require("fs");
const path = require("path");
const vm = require("vm");

const appDir = path.join(__dirname, "..", "apps", "character-inspector");
const context = { window: {}, TextEncoder, console };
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

if (failures.length) {
  console.error(failures.join("\n"));
  process.exit(1);
}

console.log("unicode inspector tests passed:", catalog.length, "catalog entries");
