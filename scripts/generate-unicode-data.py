#!/usr/bin/env python3
"""Generate curated character catalog and a compact Unicode name table."""

from __future__ import annotations

import json
import unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "apps" / "character-inspector"

CATEGORIES: dict[str, list[str]] = {
    "ASCII": [chr(cp) for cp in range(0x20, 0x7F)],
    "Arrows": list("←↑→↓↔↕↖↗↘↙↚↛↜↝↞↟↠↡↢↣↤↥↦↧↨↩↪↫↬↭↮↯↰↱↲↳↴↵↶↷↸↹↺↻↼↽↾↿⇀⇁⇂⇃⇄⇅⇆⇇⇈⇉⇊⇋⇌⇍⇎⇏⇐⇑⇒⇓⇔⇕⇖⇗⇘⇙⇚⇛⇜⇝⇞⇟⇠⇡⇢⇣⇤⇥⇦⇧⇨⇩⇪"),
    "Math": list("±×÷≠≤≥∞∑∏√∫∂∇≈≡∈∉⊂⊃⊆⊇∪∩∧∨¬∀∃∅∆∏⊕⊗⊥∠∥∴∵∶∷∼≃≅≪≫⋅⋆⋄∘∙∝∟∣∤≺≻≼≽⊕⊖⊗⊘⊙⊢⊣⊤⊥⋅⋆"),
    "Currency": list("$¢£¤¥֏؋৲৳৻૱௹฿៛₠₡₢₣₤₥₦₧₨₩₪₫€₭₮₯₰₱₲₳₴₵₶₷₸₹₺₻₼₽₾₿"),
    "Box Drawing": list("─━│┃┄┅┆┇┈┉┊┋┌┍┎┏┐┑┒┓└┕┖┗┘┙┚┛├┝┞┟┠┡┢┣┤┥┦┧┨┩┪┫┬┭┮┯┰┱┲┳┴┵┶┷┸┹┺┻┼┽┾┿╀╁╂╃╄╅╆╇╈╉╊╋═║╒╓╔╕╖╗╘╙╚╛╜╝╞╟╠╡╢╣╤╥╦╧╨╩╪╫╬"),
    "Geometric Shapes": list("■□▢▣▤▥▦▧▨▩▪▫▬▭▮▯▰▱▲△▴▵▶▷▸▹►▻▼▽▾▿◀◁◂◃◄◅◆◇◈◉◊○◌◍◎●◐◑◒◓◔◕◖◗◘◙◚◛◜◝◞◟◠◡◢◣◤◥◦◧◨◩◪◫◬◭◮◯"),
    "Stars/Symbols": list("★☆✦✧✩✪✫✬✭✮✯✰⁂⁎⁑✢✣✤✥✱✲✳✴✵✶✷✸✹✺✻✼✽✾✿❀❁❂❃❄❅❆❇❈❉❊❋♠♡♢♣♤♥♦♧☀☁☂☃☄★☆☎☏☐☑☒☓☔☕☘☝☠☢☣☦☪☮☯☸☹☺☻☼☽☾♀♂♔♕♖♗♘♙♚♛♜♝♞♟♩♪♫♬♭♮♯♰♱♲♳♴♵♶♷♸♹♺♻♼♽♾♿"),
    "Greek": list("ΑΒΓΔΕΖΗΘΙΚΛΜΝΞΟΠΡΣΤΥΦΧΨΩΪΫάέήίΰαβγδεζηθικλμνξοπρςστυφχψωϊϋόύώϐϑϒϓϔϕϖϗϘϙϚϛϜϝϞϟϠϡϰϱϲϳϴϵ϶ϷϸϹϺϻϼϽϾϿ"),
    "Punctuation": list("–—―‗‘’‚‛“”„‟†‡•‣․‥…‧‰′″‴‵‶‷‸‹›※‼‽‾‿⁀⁁⁂⁃⁄⁅⁆⁇⁈⁉⁊⁋⁌⁍⁎⁏⁐⁑⁒⁓⁕⁖⁗⁘⁙⁚⁛⁜⁝⁞"),
    "Emoji": list("😀😁😂🤣😃😄😅😆😉😊😋😎😍😘🥰😗😙😚☺️🙂🤗🤩🤔🤨😐😑😶🙄😏😣😥😮🤐😯😪😫🥱😴😌😛😜😝🤤😒😓😔😕🙃🤑😲☹️🙁😖😞😟😤😢😭😦😧😨😩🤯😬😰😱🥵🥶😳🤪😵😡😠🤬😷🤒🤕🤢🤮🤧😇🥳🥺🤠🤡🤥🤫🤭🧐🤓😈👿👹👺💀☠️👻👽👾🤖🎃😺😸😹😻😼😽🙀😿😾🙈🙉🙊💋💌💘💝💖💗💓💞💕💟❣️💔❤️🧡💛💚💙💜🖤🤍🤎💯💢💥💫💦💨🕳️💣💬👁️‍🗨️🗨️🗯️💭💤👋🤚🖐️✋🖖👌🤌🤏✌️🤞🤟🤘🤙👈👉👆🖕👇☝️👍👎✊👊🤛🤜👏🙌👐🤲🤝🙏✍️💅🤳💪🦾🦵🦿🦶👂🦻👃🧠🫀🫁🦷🦴👀👁️👅👄👶🧒👦👧🧑👱👨🧔👩🧓👴👵🙍🙎🙅🙆💁🙋🧏🙇🤦🤷👮🕵️💂🥷👷🤴👸👳👲🧕🤵👰🤰🤱👼🎅🤶🦸🦹🧙🧚🧛🧜🧝🧞🧟💆💇🚶🧍🧎🏃💃🕺🕴️👯🧖🧗🤺🏇⛷️🏂🏌️🏄🚣🏊⛹️🏋️🚴🚵🤸🤼🤽🤾🤹🧘🛀🛌👭👫👬💏💑👪🗣️👤👥🫂"),
}


VARIATION_SELECTORS = {"\ufe0e", "\ufe0f"}


def unique_chars(chars: list[str]) -> list[str]:
    seen: set[str] = set()
    ordered: list[str] = []
    for char in chars:
        if char in VARIATION_SELECTORS:
            continue
        if char not in seen:
            seen.add(char)
            ordered.append(char)
    return ordered


def display_char(char: str) -> str:
    if char == " ":
        return "␠"
    return char


def unicode_name(char: str) -> str:
    try:
        return unicodedata.name(char)
    except ValueError:
        return f"U+{ord(char):04X}"


def build_catalog() -> list[dict[str, object]]:
    catalog: list[dict[str, object]] = []
    for category, chars in CATEGORIES.items():
        for char in unique_chars(chars):
            catalog.append(
                {
                    "char": char,
                    "display": display_char(char),
                    "name": unicode_name(char),
                    "category": category,
                    "cp": ord(char),
                }
            )
    return catalog


def build_names() -> dict[str, str]:
    names: dict[str, str] = {}
    ranges = (
        list(range(0x00, 0x3000))
        + list(range(0x3000, 0x3040))
        + list(range(0x1F000, 0x1FB00))
    )
    for cp in ranges:
        char = chr(cp)
        try:
            names[f"{cp:X}"] = unicodedata.name(char)
        except ValueError:
            continue
    return names


def write_js(path: Path, assignment: str, payload: object) -> None:
    path.write_text(
        assignment + json.dumps(payload, ensure_ascii=False, indent=2) + ";\n",
        encoding="utf-8",
    )


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    catalog = build_catalog()
    names = build_names()
    write_js(OUT_DIR / "characters.js", "window.CHARACTER_CATALOG = ", catalog)
    write_js(OUT_DIR / "names.js", "window.UNICODE_NAMES = ", names)
    print(f"catalog={len(catalog)} names={len(names)}")


if __name__ == "__main__":
    main()
