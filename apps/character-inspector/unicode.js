(function (global) {
  const NAMED_ENTITIES = {
    34: "quot",
    38: "amp",
    39: "apos",
    60: "lt",
    62: "gt",
    160: "nbsp",
    161: "iexcl",
    162: "cent",
    163: "pound",
    164: "curren",
    165: "yen",
    166: "brvbar",
    167: "sect",
    168: "uml",
    169: "copy",
    170: "ordf",
    171: "laquo",
    172: "not",
    173: "shy",
    174: "reg",
    175: "macr",
    176: "deg",
    177: "plusmn",
    178: "sup2",
    179: "sup3",
    180: "acute",
    181: "micro",
    182: "para",
    183: "middot",
    184: "cedil",
    185: "sup1",
    186: "ordm",
    187: "raquo",
    188: "frac14",
    189: "frac12",
    190: "frac34",
    191: "iquest",
    215: "times",
    247: "divide",
    338: "OElig",
    339: "oelig",
    352: "Scaron",
    353: "scaron",
    376: "Yuml",
    402: "fnof",
    710: "circ",
    732: "tilde",
    913: "Alpha",
    914: "Beta",
    915: "Gamma",
    916: "Delta",
    917: "Epsilon",
    918: "Zeta",
    919: "Eta",
    920: "Theta",
    921: "Iota",
    922: "Kappa",
    923: "Lambda",
    924: "Mu",
    925: "Nu",
    926: "Xi",
    927: "Omicron",
    928: "Pi",
    929: "Rho",
    931: "Sigma",
    932: "Tau",
    933: "Upsilon",
    934: "Phi",
    935: "Chi",
    936: "Psi",
    937: "Omega",
    945: "alpha",
    946: "beta",
    947: "gamma",
    948: "delta",
    949: "epsilon",
    950: "zeta",
    951: "eta",
    952: "theta",
    953: "iota",
    954: "kappa",
    955: "lambda",
    956: "mu",
    957: "nu",
    958: "xi",
    959: "omicron",
    960: "pi",
    961: "rho",
    962: "sigmaf",
    963: "sigma",
    964: "tau",
    965: "upsilon",
    966: "phi",
    967: "chi",
    968: "psi",
    969: "omega",
    977: "thetasym",
    978: "upsih",
    982: "piv",
    8194: "ensp",
    8195: "emsp",
    8201: "thinsp",
    8204: "zwnj",
    8205: "zwj",
    8206: "lrm",
    8207: "rlm",
    8211: "ndash",
    8212: "mdash",
    8216: "lsquo",
    8217: "rsquo",
    8218: "sbquo",
    8220: "ldquo",
    8221: "rdquo",
    8222: "bdquo",
    8224: "dagger",
    8225: "Dagger",
    8226: "bull",
    8230: "hellip",
    8240: "permil",
    8242: "prime",
    8243: "Prime",
    8249: "lsaquo",
    8250: "rsaquo",
    8254: "oline",
    8260: "frasl",
    8364: "euro",
    8465: "image",
    8472: "weierp",
    8476: "real",
    8482: "trade",
    8501: "alefsym",
    8592: "larr",
    8593: "uarr",
    8594: "rarr",
    8595: "darr",
    8596: "harr",
    8629: "crarr",
    8656: "lArr",
    8657: "uArr",
    8658: "rArr",
    8659: "dArr",
    8660: "hArr",
    8704: "forall",
    8706: "part",
    8707: "exist",
    8709: "empty",
    8711: "nabla",
    8712: "isin",
    8713: "notin",
    8715: "ni",
    8719: "prod",
    8721: "sum",
    8722: "minus",
    8727: "lowast",
    8730: "radic",
    8733: "prop",
    8734: "infin",
    8736: "ang",
    8743: "and",
    8744: "or",
    8745: "cap",
    8746: "cup",
    8747: "int",
    8756: "there4",
    8764: "sim",
    8773: "cong",
    8776: "asymp",
    8800: "ne",
    8801: "equiv",
    8804: "le",
    8805: "ge",
    8834: "sub",
    8835: "sup",
    8836: "nsub",
    8838: "sube",
    8839: "supe",
    8853: "oplus",
    8855: "otimes",
    8869: "perp",
    8901: "sdot",
    8968: "lceil",
    8969: "rceil",
    8970: "lfloor",
    8971: "rfloor",
    9001: "lang",
    9002: "rang",
    9674: "loz",
    9824: "spades",
    9827: "clubs",
    9829: "hearts",
    9830: "diams",
  };

  const VARIATION_SELECTORS = {
    0xfe0e: true,
    0xfe0f: true,
  };

  function firstCodePoint(text) {
    if (!text) {
      return null;
    }
    const chars = Array.from(text);
    return chars.length ? chars[0] : null;
  }

  function codePointsOf(text) {
    return Array.from(text || "").map((part) => part.codePointAt(0));
  }

  function isRegionalIndicator(cp) {
    return cp >= 0x1f1e6 && cp <= 0x1f1ff;
  }

  function isGraphemeExtend(cp) {
    if (VARIATION_SELECTORS[cp] || cp === 0x200d) {
      return true;
    }
    if (cp >= 0x1f3fb && cp <= 0x1f3ff) {
      return true;
    }
    if (cp >= 0x300 && cp <= 0x36f) {
      return true;
    }
    if (cp >= 0x1ab0 && cp <= 0x1aff) {
      return true;
    }
    if (cp >= 0x1dc0 && cp <= 0x1dff) {
      return true;
    }
    if (cp >= 0x20d0 && cp <= 0x20ff) {
      return true;
    }
    if (cp >= 0xfe20 && cp <= 0xfe2f) {
      return true;
    }
    if (cp >= 0xe0100 && cp <= 0xe01ef) {
      return true;
    }
    return false;
  }

  function fallbackSegmentGraphemes(text) {
    const chars = Array.from(text);
    const clusters = [];
    let index = 0;
    while (index < chars.length) {
      let cluster = chars[index];
      const first = chars[index].codePointAt(0);
      index += 1;
      if (isRegionalIndicator(first) && index < chars.length && isRegionalIndicator(chars[index].codePointAt(0))) {
        cluster += chars[index];
        index += 1;
      }
      while (index < chars.length) {
        const cp = chars[index].codePointAt(0);
        if (cp === 0x200d) {
          cluster += chars[index];
          index += 1;
          if (index < chars.length) {
            cluster += chars[index];
            index += 1;
          }
          continue;
        }
        if (isGraphemeExtend(cp)) {
          cluster += chars[index];
          index += 1;
          continue;
        }
        break;
      }
      clusters.push(cluster);
    }
    return clusters;
  }

  function segmentGraphemes(text) {
    if (!text) {
      return [];
    }
    if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function") {
      return Array.from(new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text), (part) => part.segment);
    }
    return fallbackSegmentGraphemes(text);
  }

  function stripPresentation(text) {
    return Array.from(text || "")
      .filter((part) => !VARIATION_SELECTORS[part.codePointAt(0)])
      .join("");
  }

  function pickInspectTarget(raw) {
    if (!raw) {
      return null;
    }
    const clusters = segmentGraphemes(raw);
    if (clusters.length === 1) {
      return clusters[0];
    }
    const trimmed = raw.trim();
    if (!trimmed) {
      return clusters[0] || null;
    }
    const trimmedClusters = segmentGraphemes(trimmed);
    if (trimmedClusters.length === 1) {
      return trimmedClusters[0];
    }
    return (
      trimmedClusters.find((cluster) => codePointsOf(cluster).some((cp) => cp > 127)) || null
    );
  }

  function toCodePointLabel(cp) {
    return "U+" + cp.toString(16).toUpperCase().padStart(4, "0");
  }

  function utf8HexBytes(char) {
    return Array.from(new TextEncoder().encode(char))
      .map((byte) => byte.toString(16).toUpperCase().padStart(2, "0"))
      .join(" ");
  }

  function jsEscape(char) {
    return Array.from(char)
      .map((part) => {
        const cp = part.codePointAt(0);
        if (cp <= 0xffff) {
          return "\\u" + cp.toString(16).toUpperCase().padStart(4, "0");
        }
        return "\\u{" + cp.toString(16).toUpperCase() + "}";
      })
      .join("");
  }

  function cssEscape(char) {
    return Array.from(char)
      .map((part) => "\\" + part.codePointAt(0).toString(16).toUpperCase())
      .join("");
  }

  function htmlEntity(cp) {
    const decimal = "&#" + cp + ";";
    const named = NAMED_ENTITIES[cp];
    return named ? decimal + " / &" + named + ";" : decimal;
  }

  function htmlEntities(text) {
    return codePointsOf(text).map(htmlEntity).join(" ");
  }

  function algorithmicName(cp) {
    if (cp >= 0x4e00 && cp <= 0x9fff) {
      return "CJK UNIFIED IDEOGRAPH-" + cp.toString(16).toUpperCase();
    }
    if (cp >= 0x3400 && cp <= 0x4dbf) {
      return "CJK UNIFIED IDEOGRAPH-" + cp.toString(16).toUpperCase();
    }
    if (cp >= 0xac00 && cp <= 0xd7a3) {
      return "HANGUL SYLLABLE U+" + cp.toString(16).toUpperCase();
    }
    return null;
  }

  function lookupCodePointName(cp, catalogEntry) {
    if (catalogEntry && catalogEntry.name && catalogEntry.cp === cp) {
      return catalogEntry.name;
    }
    const table = global.UNICODE_NAMES || {};
    const fromTable = table[cp.toString(16).toUpperCase()];
    if (fromTable) {
      return fromTable;
    }
    return algorithmicName(cp) || toCodePointLabel(cp);
  }

  function lookupName(char, catalogEntry) {
    const cps = codePointsOf(char);
    if (!cps.length) {
      return "";
    }
    if (cps.length === 1) {
      return lookupCodePointName(cps[0], catalogEntry);
    }
    return cps
      .map((cp, index) => lookupCodePointName(cp, index === 0 ? catalogEntry : null))
      .join(" + ");
  }

  function displayCharacter(char) {
    if (char === " ") {
      return "␠ (space)";
    }
    if (char === "\t") {
      return "\\t (tab)";
    }
    if (char === "\n") {
      return "\\n (line feed)";
    }
    if (char === "\r") {
      return "\\r (carriage return)";
    }
    return char;
  }

  function inspectCharacter(char, catalogEntry) {
    const cps = codePointsOf(char);
    const cp = cps.length ? cps[0] : char.codePointAt(0);
    const name = lookupName(char, catalogEntry);
    const category = catalogEntry && catalogEntry.category ? catalogEntry.category : "Pasted / typed";
    return {
      character: displayCharacter(char),
      copyCharacter: char,
      nameCategory: name + " · " + category,
      codePoint: cps.map(toCodePointLabel).join(" "),
      decimal: cps.map(String).join(" "),
      htmlEntity: htmlEntities(char),
      utf8: utf8HexBytes(char),
      jsEscape: jsEscape(char),
      cssEscape: cssEscape(char),
      name: name,
      category: category,
      cp: cp,
      cps: cps,
    };
  }

  function normalizeQuery(query) {
    return query.trim().toLowerCase();
  }

  function matchesQuery(entry, query) {
    if (!query) {
      return true;
    }
    const hex = entry.cp.toString(16).toLowerCase();
    const padded = hex.padStart(4, "0");
    const strippedQuery = stripPresentation(query);
    const haystacks = [
      entry.char,
      stripPresentation(entry.char),
      entry.display,
      entry.name.toLowerCase(),
      entry.category.toLowerCase(),
      hex,
      padded,
      "u+" + hex,
      "u+" + padded,
      "0x" + hex,
      String(entry.cp),
    ];
    return haystacks.some((value) => {
      const haystack = String(value).toLowerCase();
      return haystack.includes(query) || (strippedQuery && haystack.includes(strippedQuery));
    });
  }

  global.UnicodeInspector = {
    firstCodePoint,
    segmentGraphemes,
    stripPresentation,
    pickInspectTarget,
    toCodePointLabel,
    utf8HexBytes,
    jsEscape,
    cssEscape,
    htmlEntity,
    lookupName,
    inspectCharacter,
    normalizeQuery,
    matchesQuery,
  };
})(window);
