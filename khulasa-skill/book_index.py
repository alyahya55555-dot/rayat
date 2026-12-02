#!/usr/bin/env python3
"""فهرسة كتاب «الخلاصة التيمية» من Word أو Markdown إلى وحدات (عنوان + نص + حواشٍ).
الاستعمال: python3 book_index.py book.docx index.json [--find "كلمة"] [--from "عنوان/رقم" --to "عنوان/رقم"]
- يقرأ عناوين Word (Heading 1/2) أو، إن لم توجد أنماط، الأسطر الغامقة القصيرة.
- القسم = عنوان المستوى الأول أو سطر يبدأ بـ«قسم»/اسم باب معروف؛ الوحدة = العنوان التالي.
- الحواشي تُلحق بالوحدة التي وردت فيها، ويُرصد فيها ذكر المذاهب ونقول الباحثين.
- يحافظ على النص كما هو حرفيًا (لا تنظيف إلا المسافات الطرفية).
"""
import sys, json, re, subprocess, argparse

SECTIONS = ["قسم العقيدة", "العقيدة", "أصول الفقه", "الطهارة", "الصلاة", "الزكاة", "الصيام", "الحج",
            "القرآن والتفسير", "فقه الذنوب", "أعمال القلوب", "السياسة الشرعية", "الجهاد", "النكاح",
            "الطلاق", "الأيمان والنذور", "الحدود", "المعاملات", "القضاء", "المقدمة", "سيرة ابن تيمية", "لمحات تيمية"]
MADHHAB = r"الحنفية|المالكية|الشافعية|الحنابلة|الجمهور|أبو حنيفة|مالك|الشافعي|أحمد"
KINDS = [("تقسيم", r"أقسام|قسمان|أنواع|نوعان|أحدها|أحدهما|منهم من|(?:ثلاثة|أربعة|خمسة|ستة)\s*:|(?:ثلاثة|أربعة|خمسة)$"), ("مراتب", r"درجات|مراتب|طبقات"),
         ("فرق/مقارنة", r"الفرق بين|مقارنة|بخلاف"), ("سؤال وجواب", r"وسئل|سُئل|فأجاب"),
         ("قاعدة", r"قاعدة|الأصل أن|ضابط"), ("مثل", r"مَثَل|مثل |كمثل"), ("سيرة/وقائع", r"سنة \(|عام \(|سجن|مناظرة")]

def to_markdown(path):
    if path.endswith(".md"): return open(path, encoding="utf-8").read()
    return subprocess.run(["pandoc", path, "-t", "markdown", "--wrap=none"], capture_output=True, text=True, check=True).stdout

def is_section(t):
    t = t.strip("*# ").strip()
    return any(t == s or t.startswith(s) for s in SECTIONS) and len(t) < 40

def parse(md):
    notes = dict(re.findall(r"^\[\^(\w+)\]:\s*(.+)$", md, flags=re.M))
    md = re.sub(r"^\[\^\w+\]:.*$", "", md, flags=re.M)
    units, sec, cur = [], None, None
    for raw in md.split("\n"):
        line = raw.strip()
        if not line: continue
        h = re.match(r"^(#+)\s*(.+)$", line)
        boldline = re.fullmatch(r"\*\*(.+?)\*\*", line)
        title = None
        if h: title = h.group(2).strip()
        elif boldline and len(boldline.group(1)) < 90: title = boldline.group(1).strip()
        if title:
            title = re.sub(r"\{[^}]*\}", "", title).strip()
            if (h and len(h.group(1)) == 1) or is_section(title):
                sec = re.sub(r"^\*+|\*+$", "", title); continue
            num = re.match(r"^([\d٠-٩]+)\s*[-–ـ.)]\s*", title)
            cur = {"n": len(units) + 1, "book_no": num.group(1) if num else None,
                   "section": sec, "title": title[num.end():] if num else title, "paras": [], "notes": []}
            units.append(cur); continue
        if cur is None: continue
        refs = re.findall(r"\[\^(\w+)\]", line)
        cur["paras"].append(line)
        cur["notes"] += [notes[r] for r in refs if r in notes]
    for u in units:
        body = " ".join(u["paras"]); allt = body + " ".join(u["notes"])
        u["kind_hints"] = [k for k, p in KINDS if re.search(p, body) or re.search(p, u["title"])]
        u["has_madhhab"] = bool(re.search(MADHHAB, " ".join(u["notes"])))
        u["has_researcher"] = bool(re.search(r"هوفر|لاووست|لاوست|المستشرق|د\. ", " ".join(u["notes"])))
        u["has_quran"] = "﴿" in body or "قال تعالى" in body
        u["words"] = len(re.findall(r"\S+", body))
        u["text_for_design"] = [re.sub(r"\[\^\w+\]", "", p) for p in u["paras"]]  # بلا أرقام الحواشي
    return units

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("src"); ap.add_argument("out"); ap.add_argument("--find")
    ap.add_argument("--from", dest="frm", help="جزء من عنوان أول مسألة في النطاق (أو رقمها)")
    ap.add_argument("--to", help="جزء من عنوان آخر مسألة في النطاق (أو رقمها)")
    a = ap.parse_args()
    units = parse(to_markdown(a.src))
    json.dump(units, open(a.out, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    secs = {}
    for u in units: secs.setdefault(u["section"], 0); secs[u["section"]] += 1
    print(f"وحدات: {len(units)}"); [print(f"  {s}: {c}") for s, c in secs.items()]
    if a.frm and a.to:
        rng = range_units(units, a.frm, a.to)
        words = sum(u["words"] for u in rng)
        json.dump(rng, open(a.out.replace(".json", "_range.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
        print(f"النطاق: {len(rng)} مسألة، {words} كلمة، الأقسام: {sorted({u['section'] for u in rng if u['section']})}")
        for u in rng: print(f"  #{u['n']} {u['title']} ({u['words']} كلمة)")
        print("تقدير: صورة واحدة تتسع عادة لـ 120–220 كلمة بحسب القالب (بخط 30–40).")
    if a.find:
        for u in units:
            if a.find in u["title"] or a.find in " ".join(u["paras"]):
                print(f"→ #{u['n']} [{u['section']}] {u['title']} | {u['words']} كلمة | {u['kind_hints']}")

def pick(units, key):
    """يحدد مسألة بعنوانها أو رقمها؛ يرفض الغموض بدل التخمين."""
    if key.isdigit(): return [u for u in units if u["n"] == int(key)]
    return [u for u in units if key in u["title"]]

def range_units(units, frm, to):
    a, b = pick(units, frm), pick(units, to)
    for k, hits in ((frm, a), (to, b)):
        if len(hits) != 1:
            raise SystemExit(f"«{k}» يطابق {len(hits)} مسألة: " + " | ".join(f"#{u['n']} {u['title']}" for u in hits[:8]) + " — اسأل المستخدم أيّها يقصد.")
    i, j = a[0]["n"], b[0]["n"]
    if i > j: i, j = j, i
    return [u for u in units if i <= u["n"] <= j]

if __name__ == "__main__":
    main()
