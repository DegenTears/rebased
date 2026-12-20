# Character & Unicode Inspector

Static HTML, CSS, and vanilla JavaScript. No build step.

## Run

From the Super Repo root:

```bash
python3 -m http.server 8000
```

Open http://127.0.0.1:8000/apps/character-inspector/

You can also open `index.html` directly from disk.

## Use

- Filter the catalog by character, name, category, or hex code point.
- Paste or type any Unicode character into the search box to inspect it immediately.
- Click a card to fill the inspector.
- Click any inspector value to copy it.

Inspector fields: Character, Name/Category, Unicode Code Point (`U+XXXX`), Decimal, HTML Entity, UTF-8 Hex Bytes, JS Escape, and CSS Escape.
