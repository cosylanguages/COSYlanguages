#!/usr/bin/env python3
"""Repair the mechanical template scaffolding in the gateway's daily bank.

The generated speaking, writing and journal cards used to embed a topic or a
task name in a fixed skeleton ("sobre el tema «la salud»", "Zum Thema „…“",
"Para a tarefa «…»: …"). This rewrites those strings so they read as ordinary
prompts and follow-up questions, while keeping every card, id and count.

Run from the repository root:

    python3 scripts/repair-daily-templates.py --check   # report only
    python3 scripts/repair-daily-templates.py           # write

The pass is idempotent: a second run finds nothing to change.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DAILY = ROOT / "data" / "daily"
LANGUAGES = ["en", "fr", "it", "ru", "el", "de", "es", "pt", "hy", "ka", "tt", "ba", "cv", "br"]
SLOTS = ["speaking", "writing", "journal"]

# A colon-prefixed label that names the task, topic or exam is scaffolding, not
# content. These markers identify it.
MARK = re.compile(
    r"(exam|exame|examen|prüfung|esame|εξέταση|экзамен|imtihan|имтихан|გამოცდ|"
    r"task|tarefa|tarea|aufgabe|compito|εργασία|задани|тапшыр|დავალ|"
    r"tema|thema|theme|topic|sujet|sujed|θέμα|теме|тема|тем|թեմ|თემ|danvez|"
    r"bezogen|diwar-benn|prueba|prova|redacción|redacção|texto|escrita|escrito|"
    r"detalle|detalhe|profundidad|profundidade|mirada|olhar|analizar|analisar|"
    r"sobre «|թեմայով|темасы|темаһы|темӑпа|schriftlichen|analyse)",
    re.I,
)

JOURNAL_PREFIX = {
    "en": "In your journal: ",
    "fr": "Dans votre journal : ",
    "it": "Nel tuo diario: ",
    "ru": "В вашем дневнике: ",
    "el": "Στο ημερολόγιό σας: ",
    "de": "In deinem Tagebuch: ",
    "es": "En tu diario: ",
    "pt": "No seu diário: ",
    "hy": "Ձեր օրագրում՝ ",
    "ka": "თქვენს დღიურში: ",
    "tt": "Көндәлегегеҙҙә: ",
    "ba": "Көндәлегегеҙҙә: ",
    "cv": "Кунсерен ҫырӑвӗнче: ",
    "br": "En ho kerzlevr: ",
}


def first_colon_outside_quotes(text: str) -> int:
    depth = 0
    opener = None
    closes = {"«": "»", "„": "“", "“": "”", '"': '"'}
    for i, ch in enumerate(text):
        if depth == 0:
            if ch in closes:
                depth, opener = 1, ch
                continue
            if ch in ":：":
                return i
        elif ch == closes.get(opener):
            depth, opener = 0, None
    return -1


def strip_label(text: str) -> str:
    """Drop leading "For the task «…»:" / "Zum Thema „…“:" style labels."""
    out = text.strip()
    while True:
        i = first_colon_outside_quotes(out)
        if i < 0:
            return out
        prefix, rest = out[:i], out[i + 1:].strip()
        if rest and MARK.search(prefix):
            out = rest
            continue
        return out


def tidy(text: str) -> str:
    text = re.sub(r"[ \t]+", " ", text)
    text = re.sub(r"\s+([,.;:?!])", r"\1", text)
    text = re.sub(r"([?!])\.", r"\1", text)
    text = re.sub(r"\.{2,}(?!\.)", ".", text)
    return re.sub(r"\s{2,}", " ", text).strip()


def normalise(text: str) -> str:
    """Final spacing pass that also preserves French spaces before ? ! : ;."""
    text = re.sub(r"\s+", " ", text)
    text = re.sub(r"\s+([,.])", r"\1", text)
    text = re.sub(r"([?!])\.", r"\1", text)
    text = re.sub(r"\.{2,}(?!\.)", ".", text)
    return text.strip()


def capitalise(text: str) -> str:
    match = re.search(r"[^\W\d_]", text, re.UNICODE)
    if match and text[match.start()].islower():
        return text[: match.start()] + text[match.start()].upper() + text[match.start() + 1:]
    return text


def contract_es(prep: str, topic: str) -> str:
    if topic.startswith("el "):
        return ("del " if prep == "de" else "al ") + topic[3:]
    return f"{prep} {topic}"


def contract_pt(prep: str, topic: str) -> str:
    article, _, rest = topic.partition(" ")
    table = {
        "de": {"a": "da", "o": "do", "as": "das", "os": "dos"},
        "em": {"a": "na", "o": "no", "as": "nas", "os": "nos"},
        "a": {"a": "à", "o": "ao", "as": "às", "os": "aos"},
        "por": {"a": "pela", "o": "pelo", "as": "pelas", "os": "pelos"},
    }
    if article in table.get(prep, {}):
        return table[prep][article] + (f" {rest}" if rest else "")
    return f"{prep} {topic}"


def _es_el_tema(topic: str) -> str:
    """After "el tema «…»", keep the topic phrase when it carries an article, so
    a plural topic does not collide with the article or the singular verb."""
    if topic.startswith(("el ", "la ", "los ", "las ")):
        return "el tema " + contract_es("de", topic)
    return topic


def _es_bare_tema(topic: str) -> str:
    """After a bare "tema «…»" (the preceding "el" stays), keep "tema de …" for
    an article topic and drop the label for a bare one."""
    if topic.startswith(("el ", "la ", "los ", "las ")):
        return "tema " + contract_es("de", topic)
    return topic


def repair_es(text: str) -> str:
    original = text
    text = re.sub(r"¿(Le|Te) gusta el tema «([^»]+)»\?", lambda m: f"¿{m.group(1)} interesa {m.group(2)}?", text)
    text = re.sub(r"¿Qué es el tema «([^»]+)»\?", lambda m: f"¿Qué le parece {m.group(1)}?", text)
    text = re.sub(r"También sobre «[^»]+»:\s*", "", text)
    text = re.sub(r"Sobre el tema «[^»]+»:\s*", "", text)
    text = re.sub(r"\s+sobre el tema «([^»]+)»", lambda m: " sobre " + m.group(1), text)
    text = re.sub(r"\s+acerca del tema «([^»]+)»", lambda m: " acerca de " + contract_es("de", m.group(1)), text)
    text = re.sub(r"\s+en torno al tema «([^»]+)»", lambda m: " en torno a " + contract_es("a", m.group(1)), text)
    text = re.sub(r"\s+del tema «([^»]+)»", lambda m: " " + contract_es("de", m.group(1)), text)
    text = re.sub(r"\s+en el tema «([^»]+)»", lambda m: " en " + m.group(1), text)
    text = re.sub(r"\s+para el tema «([^»]+)»", lambda m: " para " + m.group(1), text)
    text = re.sub(r"\s+con el tema «([^»]+)»", lambda m: " con " + m.group(1), text)
    text = re.sub(r"\s+al tema «([^»]+)»", lambda m: " " + contract_es("a", m.group(1)), text)
    text = re.sub(r"\s+el tema «([^»]+)»", lambda m: " " + _es_el_tema(m.group(1)), text)
    text = re.sub(r"\s+tema «([^»]+)»", lambda m: " " + _es_bare_tema(m.group(1)), text)
    text = re.sub(r"\s+sobre «[^»]+»", "", text)
    text = re.sub(r"\bel\s+(el|la|los|las)\b", r"\1", text, flags=re.I)
    if re.search(r"\b(Preséntate|Nombra|Di\s|Estás|Describe|Pide|Pregunta|Habla|Cuenta)\b", text):
        text = text.replace("¿Puede contarme más?", "¿Puedes contarme más?")
    return tidy(text) if text != original else text


def repair_pt(text: str) -> str:
    original = text
    text = re.sub(
        r"Gostas? do tema «([^»]+)»\?",
        lambda m: ("Gostas " if m.group(0).startswith("Gostas") else "Gosta ") + contract_pt("de", m.group(1)) + "?",
        text,
    )
    text = re.sub(r"O que é o tema «([^»]+)»\?", lambda m: f"O que pensa sobre {m.group(1)}?", text)
    text = re.sub(r"Também sobre «[^»]+»:\s*", "", text)
    text = re.sub(r"Sobre o tema «[^»]+»:\s*", "", text)
    text = re.sub(r"\s+sobre o tema «([^»]+)»", lambda m: " sobre " + m.group(1), text)
    text = re.sub(r"\s+acerca do tema «([^»]+)»", lambda m: " acerca de " + contract_pt("de", m.group(1)), text)
    text = re.sub(r"\s+em torno do tema «([^»]+)»", lambda m: " em torno de " + contract_pt("de", m.group(1)), text)
    text = re.sub(r"\s+do tema «([^»]+)»", lambda m: " " + contract_pt("de", m.group(1)), text)
    text = re.sub(r"\s+no tema «([^»]+)»", lambda m: " " + contract_pt("em", m.group(1)), text)
    text = re.sub(r"\s+para o tema «([^»]+)»", lambda m: " para " + m.group(1), text)
    text = re.sub(r"\s+com o tema «([^»]+)»", lambda m: " com " + m.group(1), text)
    text = re.sub(r"\s+ao tema «([^»]+)»", lambda m: " " + contract_pt("a", m.group(1)), text)
    text = re.sub(r"\s+o tema «([^»]+)»", lambda m: " " + m.group(1), text)
    text = re.sub(r"\s+tema «([^»]+)»", lambda m: " " + m.group(1), text)
    text = re.sub(r"\s+sobre «[^»]+»", "", text)
    return tidy(text) if text != original else text


def repair_fr(text: str) -> str:
    original = text
    text = re.sub(r"\bde\s+de\b", "de", text, flags=re.I)
    text = re.sub(r"\bdu\s+du\b", "du", text, flags=re.I)
    text = re.sub(r"\bdes\s+des\b", "des", text, flags=re.I)
    text = re.sub(r"\bà\s+à\b", "à", text, flags=re.I)
    return text if text != original else text


def _short_noun_phrase(content: str) -> bool:
    return not content.rstrip().endswith("?") and len(content.split()) <= 5


def repair_de(text: str) -> str:
    original = text
    text = re.sub(r"(Themas?\s+)[„“\"«](?:der|die|das)\s+([^„“\"»]+)[„“\"»]", r"\1\2", text)
    text = re.sub(
        r"(Themas?\s+)[„“\"«]([^„“\"»]+)[„“\"»]",
        lambda m: m.group(1) + m.group(2) if _short_noun_phrase(m.group(2)) else m.group(0),
        text,
    )
    text = re.sub(
        r"über\s+[„“\"«]([^„“\"»]+)[„“\"»]",
        lambda m: "über dieses Thema" if _short_noun_phrase(m.group(1)) else m.group(0),
        text,
    )
    return tidy(text) if text != original else text


_DE_COMPOUND_SUFFIXES = (
    "gegenbeitrag", "argument", "position", "meinung", "beispiel", "antwort",
    "bereich", "kosten", "opfer", "grund", "wert", "aspekt", "frage", "punkt", "seite",
)
_DE_COMPOUND_KEEP = {
    "hintergrund", "vordergrund", "standpunkt", "schwerpunkt", "brennpunkt", "zeitpunkt",
    "mehrwert", "gegenwert", "lebenskosten", "volksmeinung", "rückfrage", "hauptfrage",
    "gegenposition", "gegenargument", "rückantwort", "gegenseite", "lebensbereich",
    "bauernopfer",
}


def _strip_de_compound(word: str) -> str:
    lower = word.lower()
    if lower in _DE_COMPOUND_KEEP:
        return word
    for suffix in _DE_COMPOUND_SUFFIXES:
        if lower.endswith(suffix) and len(lower) > len(suffix) + 2:
            return suffix[0].upper() + suffix[1:]
    return word


def repair_de_follow_up(text: str) -> str:
    text = repair_de(text)
    pattern = r"\b(Welcher|Welches|Welche|Welchen)\s+([A-ZÄÖÜ][a-zäöüß]*(?:" + "|".join(_DE_COMPOUND_SUFFIXES) + r"))\b"
    return re.sub(pattern, lambda m: f"{m.group(1)} {_strip_de_compound(m.group(2))}", text)


def repair_it(text: str) -> str:
    original = text
    text = re.sub(r"\s+parlando\s+(?:di|del|dello|della|dei|degli|delle|dell[’'])\s*[^?.!]*(?=[?.!]|$)", "", text)
    text = text.replace("Può dirmi di più?", "Puoi dirmi di più?")
    return tidy(text) if text != original else text


def repair_ru_follow_up(text: str) -> str:
    original = text
    text = re.sub(r"в теме «[^»]+»", "в этой теме", text)
    text = re.sub(r"по теме «[^»]+»", "по этой теме", text)
    text = re.sub(r"о теме «[^»]+»", "об этой теме", text)
    text = re.sub(r"на тему «[^»]+»", "на эту тему", text)
    text = re.sub(r"темой «[^»]+»", "этой темой", text)
    text = re.sub(r"тема «[^»]+»", "эта тема", text)
    text = re.sub(r"тему «[^»]+»", "эту тему", text)
    text = re.sub(r"темы «[^»]+»", "этой темы", text)
    text = re.sub(r"теме «[^»]+»", "этой теме", text)
    for source, target in [
        ("история", "эта история"), ("истории", "этой истории"), ("историю", "эту историю"),
        ("описание", "это описание"), ("описании", "этом описании"), ("описания", "этого описания"),
        ("приглашение", "это приглашение"), ("приглашении", "этом приглашении"),
        ("сцена", "эта сцена"), ("сцене", "этой сцене"), ("сцену", "эту сцену"),
        ("спор", "этот спор"), ("спора", "этого спора"), ("споре", "этом споре"),
        ("план", "этот план"), ("плане", "этом плане"), ("плана", "этого плана"),
        ("ситуация", "эта ситуация"), ("ситуации", "этой ситуации"), ("ситуацию", "эту ситуацию"),
        ("идея", "эта идея"), ("идею", "эту идею"), ("идеи", "этой идеи"),
        ("случай", "этот случай"), ("случая", "этого случая"), ("случае", "этом случае"),
    ]:
        text = re.sub(rf"{source} «[^»]+»", target, text)
    text = re.sub(r"на «[^»]+»", "на это", text)
    return tidy(text) if text != original else text


def repair_el_follow_up(text: str) -> str:
    original = text
    text = re.sub(r"για το θέμα «[^»]+»", "για αυτό το θέμα", text)
    text = re.sub(r"του θέματος «[^»]+»", "αυτού του θέματος", text)
    text = re.sub(r"στο θέμα «[^»]+»", "σε αυτό το θέμα", text)
    text = re.sub(r"με θέμα «[^»]+»", "με αυτό το θέμα", text)
    text = re.sub(r"το θέμα «[^»]+»", "αυτό το θέμα", text)
    text = re.sub(r"θέμα «[^»]+»", "αυτό το θέμα", text)
    return tidy(text) if text != original else text


def repair_hy_follow_up(text: str) -> str:
    original = text
    text = re.sub(r"^.*?թեմա[ն]?՝[^։]*։\s*", "", text, flags=re.I)
    text = re.sub(r"«[^»]+» թեմայով", "այս թեմայով", text)
    text = re.sub(r"«[^»]+» թեմայի", "այս թեմայի", text)
    text = re.sub(r"«[^»]+» թեման", "այս թեման", text)
    text = re.sub(r"«[^»]+» թեմա", "այս թեմա", text)
    while True:
        stripped = re.sub(r"^(?:Նաև\s+)?(?:Այս\s+)?թեմայ(?:ով|ի մասին)՝\s*", "", text, flags=re.I)
        if stripped == text:
            break
        text = stripped
    return tidy(text) if text != original else text


def repair_tt_follow_up(text: str) -> str:
    original = text
    text = re.sub(r"«[^»]+» темасындагы", "бу темадагы", text)
    text = re.sub(r"«[^»]+» темасы буенча", "бу тема буенча", text)
    text = re.sub(r"«[^»]+» темасы турында", "бу тема турында", text)
    text = re.sub(r"«[^»]+» темасы", "бу тема", text)
    return tidy(text) if text != original else text


def repair_ba_follow_up(text: str) -> str:
    original = text
    text = re.sub(r"«[^»]+» темаһындағы", "был темалағы", text)
    text = re.sub(r"«[^»]+» темаһы буйынса", "был тема буйынса", text)
    text = re.sub(r"«[^»]+» темаһы тураһында", "был тема тураһында", text)
    text = re.sub(r"«[^»]+» темаһы", "был тема", text)
    return tidy(text) if text != original else text


def repair_cv_follow_up(text: str) -> str:
    original = text
    text = re.sub(r"«[^»]+» темӑпа", "ку темапа", text)
    text = re.sub(r"«[^»]+» тема ҫинчен", "ку тема ҫинчен", text)
    text = re.sub(r"«[^»]+» тема", "ку тема", text)
    return tidy(text) if text != original else text


def repair_br_follow_up(text: str) -> str:
    original = text
    text = re.sub(r"tema «[^»]+»", "an tem-mañ", text, flags=re.I)
    text = re.sub(r"diwar-benn «[^»]+»", "diwar-benn an tem-mañ", text, flags=re.I)
    return tidy(text) if text != original else text


FOLLOW_UP_REPAIR = {
    "fr": repair_fr,
    "es": repair_es,
    "pt": repair_pt,
    "de": repair_de_follow_up,
    "it": repair_it,
    "ru": repair_ru_follow_up,
    "el": repair_el_follow_up,
    "hy": repair_hy_follow_up,
    "tt": repair_tt_follow_up,
    "ba": repair_ba_follow_up,
    "cv": repair_cv_follow_up,
    "br": repair_br_follow_up,
}


def strip_turkic_leading_clause(text: str, lang: str) -> str:
    if lang not in ("tt", "ba", "cv"):
        return text
    match = re.match(r"^([^,]{3,140}),\s*(.+)$", text, re.S)
    if not match:
        return text
    first, rest = match.group(1), match.group(2)
    relation = {
        "tt": r"(турында|буенча|мәсьәлә)",
        "ba": r"(тураһында|буйынса|мәсьәлә)",
        "cv": r"([ҫç]инчен|т[ӑă]р[ӑă]х|ыйт[ӑă]вне|май[ӗĕ]пе)",
    }[lang]
    gerund = r"(гәндә|кәндә|ғанда|чух|язганда|яҙғанда)"
    if re.search(relation, first) and (re.search(gerund, first) or re.search(r"мәсьәлә", first)):
        return rest
    return text


def strip_breton_leading_clause(text: str, lang: str) -> str:
    if lang != "br":
        return text
    match = re.match(r"^([^,]{3,140}),\s*(.+)$", text, re.S)
    if match and re.search(r"(diwar-benn|war ar sujed|o labourat war)", match.group(1), re.I):
        return match.group(2)
    return text


def strip_georgian_topic_label(text: str) -> str:
    return re.sub(r"^.*?თემა\s*—\s*[^.]+\.\s*", "", text)


def repair_prompt_ru(text: str) -> str:
    original = text
    text = re.sub(r"(Расскажите|Расскажи|Поговорите|Поговори) о теме «", r"\1 на тему «", text)
    return tidy(text) if text != original else text


def strip_topic_quotes(text: str, lang: str) -> str:
    original = text
    # Armenian keeps «…» թեմայով and Georgian keeps თემის «…» because the quoted
    # nominative is the citation form; unquoting would need a genitive suffix.
    if lang == "ka":
        text = re.sub(r"(თემაზე|თემა)\s+«([^»]+)»", r"\1 \2", text)
    elif lang in ("tt", "ba"):
        text = re.sub(r"«([^»]+)» тема", r"\1 тема", text)
    elif lang == "cv":
        text = re.sub(r"«([^»]+)»\s+(тем\w*)", r"\1 \2", text)
    elif lang == "br":
        text = re.sub(r"(sujed|diwar-benn|tema)\s+«([^»]+)»", r"\1 \2", text, flags=re.I)
    return tidy(text) if text != original else text


def repair_emancipation(text: str, lang: str) -> str:
    if lang in ("es", "pt", "tt", "ba", "ka", "br"):
        return re.sub(r"«([^»]+)»:", r"\1:", text)
    if lang == "hy":
        return re.sub(r"«([^»]+)»՝", r"\1՝", text)
    if lang == "de":
        return re.sub(r"„([^“]+)“:", r"\1:", text)
    return text


def repair_prompt(lang: str, text: str) -> str:
    text = repair_emancipation(text, lang)
    if lang == "fr":
        return repair_fr(text)
    if lang == "es":
        return repair_es(text)
    if lang == "pt":
        return repair_pt(text)
    if lang == "ru":
        return repair_prompt_ru(text)
    if lang == "de":
        return repair_de(text)
    if lang == "it":
        return repair_it(text)
    if lang in ("hy", "ka", "tt", "ba", "cv", "br"):
        return strip_topic_quotes(text, lang)
    return text


def repair_follow_up(lang: str, text: str, journal: bool) -> str:
    prefix = JOURNAL_PREFIX.get(lang, "") if journal else ""
    rest = text
    if prefix and rest.startswith(prefix):
        rest = rest[len(prefix):]
    rest = strip_label(rest)
    if lang in FOLLOW_UP_REPAIR:
        rest = FOLLOW_UP_REPAIR[lang](rest)
    rest = strip_turkic_leading_clause(rest, lang)
    rest = strip_breton_leading_clause(rest, lang)
    if lang == "ka":
        rest = strip_georgian_topic_label(rest)
    rest = repair_emancipation(rest, lang)
    rest = capitalise(rest)
    return normalise(prefix + rest)


EXAM_RENAME = {
    "C1 Advanced (CAE)": "Cambridge C1 Advanced",
    "C2 Proficiency (CPE)": "Cambridge C2 Proficiency",
    "ТБУ": "ТБУ (TBL A2)",
    "ТРКИ-2": "ТРКИ-2 (TORFL-II, B2)",
    "ТРКИ-3": "ТРКИ-3 (TORFL-III, C1)",
    "CAPLE DAPLE (C1)": "CAPLE DAPLE C1",
    "CAPLE DIPLE (B2)": "CAPLE DIPLE B2",
    "CAPLE DUPLE (C2)": "CAPLE DUPLE C2",
    "CAPLE DUPLE": "CAPLE DUPLE C2",
    "ÖSD A2": "ÖSD Zertifikat A2",
    "ÖSD B2": "ÖSD Zertifikat B2",
    "ÖSD C1": "ÖSD Zertifikat C1",
    "IELTS Academic": "IELTS",
}

PART_RENAME = {
    ("en", "Cambridge A2 Key", "Part 2 · Discussion"): "Part 2 · Collaborative task",
    ("en", "Cambridge B1 Preliminary", "Part 3 · Individual long turn"): "Part 2 · Extended turn",
    ("en", "Cambridge B1 Preliminary", "Part 3 · Discussion"): "Part 3 · Collaborative task",
    ("en", "Cambridge B1 Preliminary", "Part 4 · General conversation"): "Part 4 · Discussion",
    ("en", "Cambridge C1 Advanced", "Part 3 · Long turn"): "Part 3 · Collaborative task",
    ("en", "IELTS", "Writing Task 2 · Letter"): "Writing Task 1 · Letter",
    ("en", "TOEFL iBT", "Task 1 · Independent"): "Task 1 · Independent speaking",
    ("fr", "DELF B2", "Part 2 · Exercice en interaction"): "Part 2 · Débat",
    ("es", "DELE B2", "Tarea 3 · Valoración de propuestas"): "Tarea 2 · Valoración de propuestas",
    ("es", "DELE B2", "Tarea 2 · Conversación"): "Tarea 2 · Debate",
    ("es", "DELE C1", "Tarea 1 · Monólogo"): "Tarea 1 · Exposición",
    ("es", "DELE C2", "Tarea 1 · Monólogo"): "Tarea 1 · Exposición",
    ("de", "Goethe-Zertifikat B1", "Teil 1 · Präsentation"): "Teil 2 · Präsentation",
    ("de", "Goethe-Zertifikat B1", "Teil 2 · Etwas planen"): "Teil 3 · Gemeinsam etwas planen",
}

_TRINITY_PART = {
    "Topic discussion": "Topic task",
    "Conversation": "Conversation task",
    "Speaking & Listening · Topic task": "Topic task",
    "Speaking & Listening · Conversation task": "Conversation task",
}

# The strip shows one prompt at a time, so the timer is the speaking time for
# that card, not the duration of the whole exam part.
EN_SPEAK_SECONDS = {
    ("Cambridge A2 Key", "Part 1 · Interview"): 90,
    ("Cambridge A2 Key", "Part 2 · Collaborative task"): 120,
    ("Cambridge B1 Preliminary", "Part 1 · Interview"): 90,
    ("Cambridge B1 Preliminary", "Part 2 · Extended turn"): 120,
    ("Cambridge B1 Preliminary", "Part 3 · Collaborative task"): 120,
    ("Cambridge B1 Preliminary", "Part 4 · Discussion"): 120,
    ("Cambridge B2 First", "Part 1 · Interview"): 90,
    ("Cambridge B2 First", "Part 2 · Long turn"): 120,
    ("Cambridge B2 First", "Part 3 · Collaborative task"): 120,
    ("Cambridge B2 First", "Part 4 · Discussion"): 120,
    ("Cambridge C1 Advanced", "Part 1 · Interview"): 90,
    ("Cambridge C1 Advanced", "Part 2 · Long turn"): 120,
    ("Cambridge C1 Advanced", "Part 3 · Collaborative task"): 120,
    ("Cambridge C1 Advanced", "Part 4 · Discussion"): 120,
    ("Cambridge C2 Proficiency", "Part 1 · Interview"): 90,
    ("Cambridge C2 Proficiency", "Part 2 · Collaborative task"): 120,
    ("Cambridge C2 Proficiency", "Part 3 · Long turn and follow-up"): 120,
    ("IELTS", "Part 1 · Introduction and interview"): 90,
    ("IELTS", "Part 2 · Long turn (cue card)"): 120,
    ("IELTS", "Part 3 · Discussion"): 90,
    ("ECPE", "Part 2 · Presentation with options"): 180,
    ("ECPE", "Part 3 · Extended discussion"): 180,
    ("ECPE", "Part 4 · Expressing opinions"): 180,
}

# Ellinomatheia's oral paper is one unit, so most Greek cards only said
# "Ενότητα 4 · Προφορική εξέταση". Give the explicit task verbs a task label;
# leave question-led prompts generic rather than guess.
GREEK_PART_RULES = [
    (r"^(Περιγράψτε|Περιέγραψε|Περιγράφω)\b", "Περιγραφή"),
    (r"^(Παρουσιάστε|Παρουσίασε)\b", "Παρουσίαση"),
    (r"^(Συζητήστε|Συζήτησε)\b", "Συζήτηση"),
    (r"^(Αφηγηθείτε|Διηγηθείτε|Αφηγήσου)\b", "Αφήγηση"),
    (r"^(Συγκρίνετε|Σύγκρινε)\b", "Σύγκριση"),
    (r"^(Εξηγήστε|Εξήγησε)\b", "Εξήγηση"),
    (r"^(Προτείνετε|Προτείνε)\b", "Πρόταση"),
    (r"^(Αναλύστε|Ανάλυσε)\b", "Ανάλυση"),
    (r"^(Αξιολογήστε|Αξιολόγησε)\b", "Αξιολόγηση"),
    (r"^(Διατυπώστε|Διατύπωσε)\b", "Διατύπωση άποψης"),
    (r"^(Αμφισβητήστε|Αμφισβήτησε)\b", "Αντίκρουση"),
    (r"^(Μιλήστε|Μίλησε)\b", "Ανάπτυξη θέσης"),
    (r"^(Πείτε|Πες)\s+(μια\s+)?ιστορία", "Αφήγηση"),
    (r"^(Σχεδιάστε|Σχεδίασε|Οργανώστε|Οργάνωσε)\b", "Σχεδιασμός"),
]
GREEK_ROLEPLAY = re.compile(r"^(Είστε|Βρίσκεστε)\s+σε\b", re.I)

# Dialogue, role-play and picture-description practice belongs to COSYgames.
# These overrides tag the matching gateway cards with the activity the daily
# strip uses to open the right game, instead of duplicating game content here.
CARD_OVERRIDES = {
    "el:speaking:p1": {"activity": "describe"},
    "el:speaking:c44": {"activity": "describe"},
    "el:speaking:c58": {"activity": "describe"},
    "el:speaking:p2": {"activity": "role-play"},
    "el:speaking:c49": {"part": "Ενότητα 4 · Ανάπτυξη θέσης"},
    "en:speaking:c21": {"exam": "Cambridge A2 Key", "part": "Part 1 · Interview", "activity": "interview"},
    "en:speaking:c28": {"exam": "Cambridge A2 Key", "part": "Part 1 · Interview", "activity": "interview"},
}


def normalize_metadata(lang: str, card: dict) -> bool:
    changed = False
    exam = card.get("exam")
    if exam in EXAM_RENAME:
        exam = EXAM_RENAME[exam]
        card["exam"] = exam
        changed = True
    part = card.get("part")
    if isinstance(part, str):
        new = part
        if lang == "en":
            new = re.sub(r"^Speaking Part (\d+) · ", r"Part \1 · ", new)
            new = re.sub(r"^Speaking Task (\d+) · ", r"Task \1 · ", new)
            new = re.sub(r"^Writing Part ([67]) · ", r"Reading & Writing Part \1 · ", new)
        elif lang == "de":
            new = re.sub(r"^Sprechen Teil (\d+) · ", r"Teil \1 · ", new)
        new = PART_RENAME.get((lang, exam, new), new)
        if lang == "en" and exam and exam.startswith("Trinity ISE"):
            new = _TRINITY_PART.get(new, new)
        if new != part:
            card["part"] = new
            changed = True
    if lang == "el":
        prompt = card.get("prompt") or ""
        current = (card.get("part") or "").strip()
        if GREEK_ROLEPLAY.match(prompt):
            if card.get("activity") != "role-play":
                card["activity"] = "role-play"
                changed = True
            if current == "Ενότητα 4 · Προφορική εξέταση":
                card["part"] = "Ενότητα 4 · Διάλογος σε κατάσταση"
                changed = True
        elif current == "Ενότητα 4 · Προφορική εξέταση":
            for pattern, label in GREEK_PART_RULES:
                if re.match(pattern, prompt, re.I):
                    card["part"] = "Ενότητα 4 · " + label
                    changed = True
                    break
    if lang == "en" and card.get("track") == "exam":
        seconds = EN_SPEAK_SECONDS.get((exam, card.get("part")))
        if seconds and card.get("speak_seconds") != seconds:
            card["speak_seconds"] = seconds
            changed = True
    return changed


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="report changes without writing")
    args = parser.parse_args()

    total = 0
    changed_files = 0
    for lang in LANGUAGES:
        for slot in SLOTS:
            path = DAILY / lang / f"{slot}.json"
            raw = path.read_text(encoding="utf-8")
            cards = json.loads(raw)
            changed = 0
            for card in cards:
                prompt = card.get("prompt")
                if isinstance(prompt, str):
                    repaired = normalise(capitalise(repair_prompt(lang, prompt)))
                    if repaired != prompt:
                        card["prompt"] = repaired
                        changed += 1
                follow_ups = card.get("follow_ups")
                if isinstance(follow_ups, list):
                    repaired_ups = [repair_follow_up(lang, item, slot == "journal") for item in follow_ups]
                    if repaired_ups != follow_ups:
                        card["follow_ups"] = repaired_ups
                        changed += 1
                for key, value in CARD_OVERRIDES.get(card.get("id"), {}).items():
                    if card.get(key) != value:
                        card[key] = value
                        changed += 1
                if normalize_metadata(lang, card):
                    changed += 1
            if changed:
                total += changed
                changed_files += 1
                if not args.check:
                    path.write_text(json.dumps(cards, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
                print(f"{lang}/{slot}: {changed} cards")
    verb = "would change" if args.check else "changed"
    print(f"\n{verb} {total} cards across {changed_files} files")
    return 0


if __name__ == "__main__":
    sys.exit(main())
