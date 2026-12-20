(function () {
  const catalog = window.CHARACTER_CATALOG || [];
  const inspectorApi = window.UnicodeInspector;
  const searchBox = document.getElementById("search-box");
  const grid = document.getElementById("grid-container");
  const categoryBar = document.getElementById("category-bar");
  const details = document.getElementById("inspector-details");
  const copyStatus = document.getElementById("copy-status");

  const categories = ["All"].concat(
    Array.from(new Set(catalog.map((entry) => entry.category)))
  );

  let activeCategory = "All";
  const defaultEntry = catalog.find((entry) => entry.char === "A") || catalog[0] || null;
  let selectedKey = defaultEntry ? catalogKey(defaultEntry) : null;

  function catalogKey(entry) {
    return entry.category + ":" + entry.cp;
  }

  function findCatalogEntry(char) {
    const exact = catalog.find((entry) => entry.char === char);
    if (exact) {
      return exact;
    }
    const stripped = inspectorApi.stripPresentation(char);
    if (stripped && stripped !== char) {
      return catalog.find((entry) => entry.char === stripped) || null;
    }
    return null;
  }

  function setCopyStatus(message) {
    copyStatus.textContent = message;
  }

  function copyWithFallback(text) {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.select();
    const copied = document.execCommand("copy");
    area.remove();
    return copied;
  }

  async function copyValue(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        setCopyStatus("Copied: " + text);
        return;
      }
    } catch (error) {
      // Fall through to the textarea copy path when clipboard permission is denied.
    }
    try {
      if (copyWithFallback(text)) {
        setCopyStatus("Copied: " + text);
        return;
      }
    } catch (error) {
      // Report the failure below.
    }
    setCopyStatus("Copy failed. Select the value and copy it manually.");
  }

  function renderInspector(char, catalogEntry) {
    const info = inspectorApi.inspectCharacter(char, catalogEntry);
    const values = {
      character: info.character,
      nameCategory: info.nameCategory,
      codePoint: info.codePoint,
      decimal: info.decimal,
      htmlEntity: info.htmlEntity,
      utf8: info.utf8,
      jsEscape: info.jsEscape,
      cssEscape: info.cssEscape,
    };
    Object.keys(values).forEach((field) => {
      const node = details.querySelector('[data-field="' + field + '"]');
      node.textContent = values[field];
      node.dataset.copy = field === "character" ? info.copyCharacter : values[field];
    });
    selectedKey = catalogEntry ? catalogKey(catalogEntry) : "pasted:" + info.codePoint;
    highlightSelected();
  }

  function highlightSelected() {
    grid.querySelectorAll(".char-card").forEach((card) => {
      card.classList.toggle("selected", card.dataset.key === selectedKey);
    });
  }

  function filteredCatalog() {
    const query = inspectorApi.normalizeQuery(searchBox.value);
    return catalog.filter((entry) => {
      const categoryOk = activeCategory === "All" || entry.category === activeCategory;
      return categoryOk && inspectorApi.matchesQuery(entry, query);
    });
  }

  function renderGrid() {
    const entries = filteredCatalog();
    grid.replaceChildren();
    if (!entries.length) {
      const empty = document.createElement("div");
      empty.className = "grid-empty";
      empty.textContent = "No catalog matches. Paste a character to inspect it directly.";
      grid.appendChild(empty);
      return;
    }
    entries.forEach((entry) => {
      const card = document.createElement("button");
      card.type = "button";
      card.className = "char-card";
      card.dataset.key = catalogKey(entry);
      card.title = entry.name + " · " + inspectorApi.toCodePointLabel(entry.cp);
      card.textContent = entry.display;
      card.addEventListener("click", () => {
        renderInspector(entry.char, entry);
      });
      grid.appendChild(card);
    });
    highlightSelected();
  }

  function inspectFromSearch() {
    const raw = searchBox.value;
    const target = inspectorApi.pickInspectTarget(raw);
    if (target) {
      renderInspector(target, findCatalogEntry(target));
    }
    renderGrid();
    const query = inspectorApi.normalizeQuery(raw);
    if (!query || target) {
      return;
    }
    const hexMatch = query.match(/^(?:u\+|0x)?([0-9a-f]{2,6})$/i);
    if (hexMatch) {
      const cp = parseInt(hexMatch[1], 16);
      if (cp >= 0 && cp <= 0x10ffff && !(cp >= 0xd800 && cp <= 0xdfff)) {
        const char = String.fromCodePoint(cp);
        renderInspector(char, findCatalogEntry(char));
      }
    }
  }

  function renderCategories() {
    categoryBar.replaceChildren();
    categories.forEach((category) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "category-chip" + (category === activeCategory ? " active" : "");
      chip.textContent = category;
      chip.addEventListener("click", () => {
        activeCategory = category;
        renderCategories();
        renderGrid();
      });
      categoryBar.appendChild(chip);
    });
  }

  details.addEventListener("click", (event) => {
    const value = event.target.closest(".value");
    if (!value || !value.dataset.copy) {
      return;
    }
    copyValue(value.dataset.copy);
  });

  searchBox.addEventListener("input", inspectFromSearch);
  searchBox.addEventListener("paste", () => {
    window.setTimeout(inspectFromSearch, 0);
  });

  renderCategories();
  renderGrid();
  if (defaultEntry) {
    renderInspector(defaultEntry.char, defaultEntry);
  }
})();
