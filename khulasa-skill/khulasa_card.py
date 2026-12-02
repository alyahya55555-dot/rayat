#!/usr/bin/env python3
"""مولّد بطاقات «الخلاصة التيمية»: سبعة قوالب (path, matrix, mizan, quote, fatwa, decade, table) بسمتين (light / night).
الاستعمال: python3 khulasa_card.py spec.json out [--fonts auto|DIR|ZIP] [--source source.txt]
يُخرج: out.html و out.png (2160×3840) ويطبع تقرير الفحص ويرجع بـ 0 إن صلحت الصورة للتسليم.
"""
import json, sys, re, glob, os, html, argparse

LEXICON = {  # كلمات جُرّبت وظهر مدّها في خط العناوين (تطويلتان)
    "تيمية": "تيميــة", "التيمية": "التيميــة", "الحلقة": "الحلقــة", "حاشية": "حاشيــة",
    "الحاشية": "الحاشيــة", "رسالة": "رسالــة", "السجن": "السجــن", "للعلم": "للعلــم",
    "بعد": "بعــد", "السبيل": "السبيــل", "طبقت": "طبقــت", "رؤيته": "رؤيتــه", "هوفر": "هوفــر",
    "الاستعانة": "الاستعانــة", "والاستعانة": "والاستعانــة", "بين": "بيــن", "الحسد": "الحســد", "سجنه": "سجنــه",
    "لأحد": "لأحــد", "عبادته": "عبادتــه", "المتقين": "المتقيــن", "طائفة": "طائفــة", "نعمة": "نعمــة",
    "العقيدة": "العقيــدة", "والملائكة": "والملائكــة", "أفضل": "أفضــل", "سئل": "سئــل", "سُئل": "سُئــل",
    "والفلاحين": "والفلاحيــن", "البداية": "البدايــة", "النهاية": "النهايــة", "القيامة": "القيامــة", "الإسلام": "الإســلام", "شيخ": "شيــخ",
}

FONT_REPO = "https://raw.githubusercontent.com/alyahya55555-dot/rayat/main/fonts/"
FONT_FILES = ["thmanyahserifdisplay/woff2/thmanyahserifdisplay-Bold.woff2", "thmanyahserifdisplay/woff2/thmanyahserifdisplay-Black.woff2",
              "thmanyahseriftext/woff2/thmanyahseriftext-Regular.woff2", "thmanyahseriftext/woff2/thmanyahseriftext-Bold.woff2",
              "thmanyahsans/woff2/thmanyahsans-Medium.woff2", "thmanyahsans/woff2/thmanyahsans-Bold.woff2"]

def fetch_fonts(dest=os.path.expanduser("~/.cache/thmanyah")):
    """ينزّل خط ثمانية من مستودع المشروع العام (بإذن مالك ثمانية) مرة واحدة ويخزّنه."""
    import urllib.request
    for f in FONT_FILES:
        p = os.path.join(dest, os.path.basename(f))
        if os.path.exists(p) and os.path.getsize(p) > 10000: continue
        os.makedirs(dest, exist_ok=True)
        try: urllib.request.urlretrieve(FONT_REPO + f, p)
        except Exception as e: raise SystemExit(f"تعذّر تنزيل الخط ({e}). جرّب: curl -sSLo {p} {FONT_REPO + f}")
    return dest

AMIRI_ZIP = "https://github.com/aliftype/amiri/releases/download/1.000/Amiri-1.000.zip"

def fetch_amiri(dest=os.path.expanduser("~/.cache/thmanyah")):
    """خط أميري (OFL) لرموز ليست في خط ثمانية: ﷺ ﷻ ﷲ، وللآيات (Amiri Quran)."""
    import urllib.request, zipfile, io
    need = [os.path.join(dest, n) for n in ("Amiri-Regular.ttf", "AmiriQuran.ttf")]
    if all(os.path.exists(p) for p in need): return need
    try:
        z = zipfile.ZipFile(io.BytesIO(urllib.request.urlopen(AMIRI_ZIP, timeout=60).read()))
        os.makedirs(dest, exist_ok=True)
        for n in z.namelist():
            if os.path.basename(n) in ("Amiri-Regular.ttf", "AmiriQuran.ttf"):
                open(os.path.join(dest, os.path.basename(n)), "wb").write(z.read(n))
    except Exception as e:
        print("تنبيه: تعذّر تنزيل خط أميري لرمز ﷺ والآيات:", e)
    return [p for p in need if os.path.exists(p)]

def find_fonts(d):
    """يقبل مجلدًا فيه ملفات الحزمة الرسمية (OTF) أو woff2، أو ملف Thmanyah-Font-Family.zip نفسه."""
    if d == "auto": d = fetch_fonts()
    if d.lower().endswith(".zip"):
        import zipfile; out = os.path.splitext(d)[0] + "_fonts"
        zipfile.ZipFile(d).extractall(out); d = out
    want = {("TD", 700): ["*erif*isplay*Bold*", "*Serif_Display-700*"],
            ("TD", 900): ["*erif*isplay*Black*", "*Serif_Display-900*"],
            ("TT", 400): ["*erif*ext*Regular*", "*Serif_Text-400*"],
            ("TT", 700): ["*erif*ext*Bold*", "*Serif_Text-700*"],
            ("TS", 500): ["*ans*Medium*", "*Sans-500*"],
            ("TS", 700): ["*ans*Bold*", "*Sans-700*"]}
    rules, missing = [], []
    for (fam, w), pats in want.items():
        hit = None
        for p in pats:
            c = [f for f in glob.glob(os.path.join(d, "**", p), recursive=True)
                 if f.lower().endswith((".otf", ".woff2", ".ttf")) and "italic" not in f.lower()]
            if c: hit = sorted(c, key=len)[0]; break
        if not hit: missing.append(f"{fam}-{w}"); continue
        rules.append(f'@font-face{{font-family:{fam};src:url("file://{os.path.abspath(hit)}");font-weight:{w}}}')
    for p in fetch_amiri():  # رموز ﷺ ونحوها تُرسم بأميري داخل العائلات نفسها، والآيات بعائلة Q
        if p.endswith("AmiriQuran.ttf"):
            rules.append(f'@font-face{{font-family:Q;src:url("file://{p}")}}')
        else:
            for fam, w in (("TD", 700), ("TD", 900), ("TT", 400), ("TT", 700), ("TS", 500), ("TS", 700)):
                rules.append(f'@font-face{{font-family:{fam};src:url("file://{p}");font-weight:{w};unicode-range:U+FDF2,U+FDFA,U+FDFB,U+FDFD}}')
    if missing:
        raise SystemExit("خطوط ناقصة: " + ", ".join(missing) + " — اطلب الحزمة الرسمية من المستخدم (font.thmanyah.com).")
    return "\n".join(rules)

def kash(s, on=True):
    if not on: return s
    out = []
    for w in s.split(" "):
        m = re.match(r"^([^\w]*)(.*?)([^\w]*)$", w)  # افصل الترقيم: «أفضل؟» تُمدّ كـ«أفضل»
        out.append(m.group(1) + LEXICON.get(m.group(2), m.group(2)) + m.group(3))
    return " ".join(out)

def inline(s):
    """==نص== تظليل، **نص** غامق، \\n سطر جديد. كل شيء آخر يُهرَّب."""
    s = re.sub(r" (\S{1,14})$", "\u00a0\\1", s.rstrip())  # ألصق آخر كلمتين: لا كلمة يتيمة
    s = re.sub(r" (ﷺ|ﷻ|رضي الله عنه)", "\u00a0\\1", s)   # لا يبدأ سطر بـ ﷺ مفصولة عن الاسم
    s = html.escape(s, quote=False)
    s = re.sub(r"==(.+?)==", r"<mark>\1</mark>", s)
    s = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", s)
    s = re.sub(r"\^\^(.+?)\^\^", r'<span class="sw">\1</span>', s)   # حرف مرسل
    return s.replace("\n", "<br>")

CSS_COMMON = """
*{box-sizing:border-box;margin:0;padding:0}
body{width:1080px;height:1920px;position:relative;overflow:hidden;background:var(--bg);color:var(--ink)}
.page{position:absolute;inset:0;padding:0 98px}
.head{display:flex;flex-direction:row-reverse;justify-content:space-between;align-items:center;padding-top:var(--top)}
.medal{width:92px;height:92px;border-radius:50%;display:flex;flex-direction:column;align-items:center;justify-content:center;background:var(--medal);box-shadow:0 0 0 5px var(--bg),0 0 0 6.5px var(--gold)}
.medal small{font-family:TS;font-weight:700;font-size:19px;color:var(--medalSub);line-height:1;margin-bottom:2px}
.medal b{font-family:TD;font-weight:900;font-size:44px;line-height:.9;color:var(--medalInk)}
.label{font-family:TS;font-weight:500;font-size:25px;color:var(--mut);display:flex;align-items:center;gap:16px}
.label b{color:var(--acc);font-weight:700}
.label i{width:6px;height:6px;background:var(--gold);transform:rotate(45deg)}
h1{margin-top:20px;text-align:center;font-family:TD;font-weight:900;font-size:var(--h1);line-height:1.65}
h1 span{display:block;width:fit-content;margin:0 auto;white-space:nowrap} h1 .l1{color:var(--ink)} h1 .l2{color:var(--title2)}
.sub{margin-top:22px;text-align:center;font-family:TD;font-weight:700;font-size:31px;color:var(--mut)}
.gap{height:var(--gap)}
.steps{display:flex;flex-direction:column;gap:46px}
.grp{position:relative;display:flex;flex-direction:column;gap:32px}
.grp:before{content:"";position:absolute;right:28px;top:52px;bottom:0;width:1.6px;background:linear-gradient(to bottom,var(--gold),rgba(176,138,74,.25))}
.st{display:flex;gap:24px;align-items:flex-start}
.n{flex:0 0 58px;height:58px;margin-top:4px;display:flex;align-items:center;justify-content:center;position:relative}
.n:before{content:"";position:absolute;inset:8px;border:1.6px solid var(--gold);transform:rotate(45deg);background:var(--bg)}
.n span{position:relative;font-family:TD;font-weight:900;font-size:30px;color:var(--acc);padding-top:4px}
.tx{flex:1}
.st h2{font-family:TD;font-weight:700;font-size:44px;line-height:1.3;color:var(--ink)}
.st p{margin-top:6px;font-family:TT;font-weight:400;font-size:30px;line-height:1.8;color:var(--body);text-wrap:pretty}
.st p b{font-weight:700;color:var(--ink)}
.st mark{background:var(--mk);color:var(--mkInk);font-weight:700;padding:0;-webkit-box-decoration-break:clone;box-decoration-break:clone}
.st blockquote{margin-top:14px;padding:4px 24px 4px 0;border-right:3px solid var(--gold);font-family:TD;font-weight:700;font-size:35px;line-height:1.85;color:var(--acc)}
.sw{font-feature-settings:"salt" 1}
.st blockquote.hd{font-family:TT;font-weight:700;line-height:2.15}
.cont{margin-top:26px;text-align:left;font-family:TS;font-weight:700;font-size:24px;color:var(--acc)}
.foot{position:absolute;left:90px;right:90px;bottom:var(--fb);font-family:TS;font-weight:500;color:var(--mut2);text-align:center}
.foot div{font-size:22px;line-height:1.7}
.foot b{font-weight:700;color:var(--acc)}
"""
THEMES = {
 "light": """:root{--bg:#F7F2E9;--ink:#1E1A17;--body:#2B241F;--acc:ACC;--title2:ACC;--gold:#B08A4A;--mut:#4F453D;--mut2:#5A4F46;
 --medal:ACC;--medalInk:#FFF8EC;--medalSub:#E7CFA6;--mk:linear-gradient(to top,rgba(201,160,80,.38) 0 42%,transparent 42%);--mkInk:#1E1A17;
 --top:84px;--fb:76px;--h1:98px;--gap:44px}
 body:before{content:"";position:absolute;inset:0;background:radial-gradient(1000px 700px at 85% 0%,rgba(255,255,255,.9),transparent 70%)}
 .fr{position:absolute;inset:40px;border:1.5px solid var(--gold)} .fr:after{content:"";position:absolute;inset:8px;border:.8px solid #DCC8A2}""",
 "night": """:root{--bg:#101722;--ink:#F4EBDA;--body:#E6DCCA;--acc:#D8B46A;--title2:#D8B46A;--gold:#C9A45C;--mut:#CFC4B1;--mut2:#C2B7A4;
 --medal:#C9A45C;--medalInk:#101722;--medalSub:#2A2418;--mk:linear-gradient(to top,rgba(216,180,106,.6) 0 3px,transparent 3px);--mkInk:#FFF6E4;
 --top:84px;--fb:72px;--h1:90px;--gap:30px}
 body{background:radial-gradient(1200px 900px at 50% -8%,#24303F 0%,#141C28 45%,#0E141D 100%)}
 .glow{position:absolute;left:0;right:0;top:0;height:900px;background:radial-gradient(420px 520px at 50% 0%,rgba(232,196,120,.22),transparent 70%)}
 svg.arch{position:absolute;inset:0} .head{flex-direction:column;justify-content:flex-start} .label{margin-top:12px;flex-wrap:wrap;justify-content:center;max-width:520px;row-gap:6px;text-align:center}""",
}
ARCH = ('<svg class="arch" width="1080" height="1920" viewBox="0 0 1080 1920"><defs><clipPath id="w"><path d="M48,440 A640,640 0 0 1 540,56 A640,640 0 0 1 1032,440 L1032,1872 L48,1872 Z"/></clipPath>'
        '<linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E8C478" stop-opacity=".30"/><stop offset="1" stop-color="#E8C478" stop-opacity="0"/></linearGradient></defs>'
        '<g clip-path="url(#w)">' + "".join(f'<rect x="{x}" y="56" width="3" height="330" fill="url(#b)"/>' for x in range(394, 700, 48)) + '</g>'
        '<path d="M48,440 A640,640 0 0 1 540,56 A640,640 0 0 1 1032,440 L1032,1872 L48,1872 Z" fill="none" stroke="#C9A45C" stroke-width="1.8"/>'
        '<path d="M60,444 A626,626 0 0 1 540,70 A626,626 0 0 1 1020,444 L1020,1860 L60,1860 Z" fill="none" stroke="#C9A45C" stroke-opacity=".45"/></svg>')

LAYOUT_CSS = """

/* fatwa: محطتان زمنيتان */
.stations{position:relative;display:grid;grid-template-columns:1fr 1fr;gap:26px;margin:8px 0 44px}
.stations:before{content:"";position:absolute;top:117px;right:25%;left:25%;height:2px;background:linear-gradient(to left,var(--gold),var(--acc))}
.stn{text-align:center;position:relative}
.stn .when{font-family:TD;font-weight:700;font-size:30px;line-height:1.6;color:var(--ink);margin-bottom:16px;min-height:96px;display:flex;align-items:flex-end;justify-content:center}
.stn .dot{width:34px;height:34px;border-radius:50%;margin:0 auto 14px;background:var(--bg);border:3px solid var(--gold);position:relative;z-index:1}
.stn.b .dot{background:var(--acc);border-color:var(--acc)}
.stn .tag{font-family:TD;font-weight:900;font-size:46px;color:var(--ink);margin-bottom:12px}
.stn .who{display:inline-block;font-family:TD;font-weight:700;font-size:34px;padding:12px 22px;border-radius:14px;background:rgba(255,255,255,.7);border:1.6px solid var(--gold);color:var(--ink)}
.stn.b .who{background:var(--acc);border-color:var(--acc);color:#FFF8EC}
/* decade: عِقد معدود */
.dec{display:grid;grid-template-columns:1fr 1fr;gap:14px 16px;margin-top:34px}
.dec .it{display:flex;align-items:center;gap:16px;padding:14px 18px;border-radius:16px;background:rgba(255,255,255,.7);border:1.4px solid rgba(176,138,74,.55)}
.dec .it b{flex:0 0 50px;height:50px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:var(--acc);color:#FFF8EC;font-family:TD;font-weight:900;font-size:28px;padding-top:4px}
.dec .it span{font-family:TD;font-weight:700;font-size:var(--dbs);line-height:1.6;color:var(--ink)}
.dec .it.wide{grid-column:1 / -1}
/* table: المذاهب */
.tbl{width:100%;border-collapse:separate;border-spacing:0 10px;margin-top:30px}
.tbl th{font-family:TS;font-weight:700;font-size:26px;color:var(--mut);padding:0 10px 4px}
.tbl td{background:rgba(255,255,255,.7);padding:14px 16px;text-align:center;border-top:1.4px solid rgba(176,138,74,.45);border-bottom:1.4px solid rgba(176,138,74,.45)}
.tbl td:first-child{text-align:right;font-family:TD;font-weight:700;font-size:var(--tbs);color:var(--ink);border-right:1.4px solid rgba(176,138,74,.45);border-radius:0 14px 14px 0}
.tbl td:last-child{border-left:1.4px solid rgba(176,138,74,.45);border-radius:14px 0 0 14px}
.tbl tr.me td{background:var(--acc);border-color:var(--acc)} .tbl tr.me td:first-child{color:#FFF8EC}
.tbl svg{width:40px;height:40px;vertical-align:middle}
.tbl .yes{color:#3E7A3A} .tbl .no{color:#9B3A3A} .tbl tr.me .yes,.tbl tr.me .no{color:#FFF8EC}
.tbl .note{display:block;font-family:TT;font-weight:700;font-size:25px;color:#3B332D;margin-top:6px}
.lead{font-family:TD;font-weight:700;font-size:38px;line-height:1.7;color:var(--ink);text-align:center;margin-bottom:34px}
/* matrix */
.mx{display:grid;grid-template-columns:120px minmax(0,1fr) minmax(0,1fr);grid-template-rows:auto auto auto;gap:16px;margin-bottom:48px;align-items:stretch}
.mx .ax{display:flex;align-items:center;justify-content:center;gap:10px;font-family:TS;font-weight:700;font-size:26px;color:var(--ink)}
.mx .ax.row{flex-direction:column;gap:6px;text-align:center;line-height:1.3}
.mx .ax svg{width:30px;height:30px;flex:0 0 30px}
.cell{border-radius:18px;padding:24px 26px 26px;display:block;position:relative} .cell .cn{margin-bottom:10px}
.cell .cn{font-family:TD;font-weight:900;font-size:34px;line-height:1}
.cell .ch{font-family:TD;font-weight:700;font-size:33px;line-height:1.65}
.cell.t-best{background:var(--acc);color:#FFF8EC;box-shadow:0 10px 30px rgba(0,0,0,.12)} .cell.t-best .cn{color:#E7CFA6}
.cell.t-mid{background:rgba(255,255,255,.65);border:1.6px solid var(--gold);color:var(--ink)} .cell.t-mid .cn{color:var(--acc)}
.cell.t-worst{background:rgba(90,79,70,.06);border:1.6px dashed #9C8F82;color:#3B332D} .cell.t-worst .cn{color:#5A4F46}
.tone{display:inline-block;width:14px;height:14px;border-radius:4px;margin-left:10px;vertical-align:middle}
/* mizan */
.beam{display:block;margin:0 auto 26px}
.pans{display:grid;grid-template-columns:1fr 1fr;gap:22px;margin:4px 0 40px}
.pan{border-radius:18px;padding:26px 24px;text-align:center}
.pan h3{font-family:TD;font-weight:900;font-size:50px;line-height:1.2;margin-bottom:14px}
.pan p{font-family:TT;font-weight:700;font-size:var(--pbs);line-height:1.85}
.pan.neg{background:rgba(122,30,42,.07);border:1.6px solid rgba(122,30,42,.35)} .pan.neg h3{color:#7A1E2A}
.pan.pos{background:rgba(62,90,58,.08);border:1.6px solid rgba(62,90,58,.4)} .pan.pos h3{color:#3E5A3A}
/* quote */
.qwrap{position:relative;padding:0 10px 10px}
.qorn{display:block;margin:0 auto 18px;width:120px;height:46px}
.qwrap .intro{font-family:TS;font-weight:700;font-size:28px;color:var(--acc);margin-bottom:10px}
.qwrap p.qt{font-family:TD;font-weight:700;font-size:var(--qbs);line-height:1.95;color:var(--ink);text-wrap:pretty}
.qwrap p.qt mark{background:none;color:var(--acc);font-weight:900;text-decoration:underline;text-decoration-color:var(--gold);text-decoration-thickness:3px;text-underline-offset:14px}
.qsign{margin-top:30px;display:flex;align-items:center;gap:16px;font-family:TS;font-weight:700;font-size:26px;color:var(--mut)}
.qsign:before{content:"";width:60px;height:2px;background:var(--gold)}
"""
CHECK = '<svg viewBox="0 0 30 30"><circle cx="15" cy="15" r="14" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 15.5l4 4 8-9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
CROSS = '<svg viewBox="0 0 30 30"><circle cx="15" cy="15" r="14" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 10l10 10M20 10l-10 10" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>'
AR = "٠١٢٣٤٥٦٧٨٩"
def ar(n): return "".join(AR[int(c)] for c in str(n))

def cards(spec, groups, start):
    h, n = [], start - 1
    for g in groups:
        h.append('<div class="grp">')
        for c in g:
            n += 1
            body = "".join(f"<p>{inline(b['p'])}</p>" if "p" in b else
                           f'<blockquote class="hd">{inline(b["hadith"])}</blockquote>' if "hadith" in b else
                           f"<blockquote>{inline(b['quote'])}</blockquote>" for b in c["blocks"])
            ttl = f'<h2>{kash(c["title"], spec.get("auto_kashida", True))}</h2>' if c.get("title") else ""
            h.append(f'<div class="st"><div class="n"><span>{ar(c.get("n", n))}</span></div><div class="tx">{ttl}{body}</div></div>')
        h.append("</div>")
    return "".join(h)

def body_path(spec):
    return '<div class="steps">' + cards(spec, spec["groups"], int(spec.get("start", 1))) + "</div>"

def body_matrix(spec):
    K = spec.get("auto_kashida", True); ax = spec["axes"]
    head = (f'<div></div><div class="ax">{CHECK}{kash(ax["x"],K)}</div><div class="ax" style="color:#5A4F46">{CROSS}{kash(ax["x"],K)}</div>')
    rows = []
    for yi, yv in enumerate([1, 0]):
        rows.append(f'<div class="ax row" style="{"" if yv else "color:#5A4F46"}">{CHECK if yv else CROSS}{kash(ax["y"],K)}</div>')
        for xv in [1, 0]:
            c = next(c for c in spec["cells"] if c["x"] == xv and c["y"] == yv)
            rows.append(f'<div class="cell t-{c["tone"]}"><div class="cn">{ar(c["n"])}</div><div class="ch">{inline(c["head"])}</div></div>')
    lead = f'<p class="lead">{inline(spec["lead"])}</p>' if spec.get("lead") else ""
    return f'<div class="steps">{lead}<div class="mx">{head}{"".join(rows)}</div>' + cards(spec, spec.get("groups", []), int(spec.get("start", 1))) + "</div>"

def body_mizan(spec):
    beam = ('<svg class="beam" width="390" height="156" viewBox="0 0 300 120"><g fill="none" stroke="var(--gold)" stroke-width="3" stroke-linecap="round">'
            '<path d="M150 18v84M110 104h80M40 38h220"/><circle cx="150" cy="18" r="8" fill="var(--gold)"/>'
            '<path d="M40 38l-26 46h52zM260 38l-26 46h52z"/></g></svg>')
    pans = "".join(f'<div class="pan {p["tone"]}"><h3>{kash(p["label"], spec.get("auto_kashida", True))}</h3><p>{inline(p["text"])}</p></div>' for p in spec["pans"])
    before = "".join(f"<p>{inline(b)}</p>" for b in spec.get("before", []))
    after = "".join(f"<p>{inline(b)}</p>" for b in spec.get("after", []))
    return (f'<div class="steps"><div class="st"><div class="tx">{before}</div></div><div style="height:34px"></div>{beam}<div class="pans">{pans}</div>'
            f'<div class="st"><div class="tx">{after}</div></div></div>')

def body_quote(spec):
    intro = f'<div class="intro">{inline(spec["intro"])}</div>' if spec.get("intro") else ""
    sign = f'<div class="qsign">{inline(spec["sign"])}</div>' if spec.get("sign") else ""
    orn = ('<svg class="qorn" viewBox="0 0 120 46"><g fill="none" stroke="var(--gold)" stroke-width="2"><path d="M4 23h40M76 23h40"/>'
           '<path d="M60 6l14 17-14 17-14-17z" fill="var(--gold)" fill-opacity=".25"/></g></svg>')
    return f'<div class="steps"><div class="qwrap">{orn}{intro}<p class="qt">{inline(spec["quote"])}</p>{sign}</div></div>'


def body_fatwa(spec):
    st = "".join(f'<div class="stn {"b" if i else ""}"><div class="when">{inline(x["when"])}</div><div class="dot"></div>'
                 f'<div class="tag">{kash(x["tag"], spec.get("auto_kashida", True))}</div><div class="who">{inline(x["who"])}</div></div>'
                 for i, x in enumerate(spec["stations"]))
    ans = "".join(f"<p>{inline(b)}</p>" for b in spec["answer"])
    return f'<div class="steps"><div class="stations">{st}</div><div class="st"><div class="tx">{ans}</div></div></div>'

def body_decade(spec):
    lead = "".join(f"<p>{inline(b)}</p>" for b in spec.get("lead", []))
    its = "".join(f'<div class="it{" wide" if len(x) > 45 else ""}"><b>{ar(i+1)}</b><span>{inline(x)}</span></div>' for i, x in enumerate(spec["items"]))
    return f'<div class="steps"><div class="st"><div class="tx">{lead}</div></div><div class="dec">{its}</div></div>'

def body_table(spec):
    lead = "".join(f"<p>{inline(b)}</p>" for b in spec.get("lead", []))
    head = "<tr><th></th>" + "".join(f"<th>{c}</th>" for c in spec["cols"]) + "</tr>"
    rows = ""
    for r in spec["rows"]:
        cells = "".join(f'<td class="{"yes" if v else "no"}">{CHECK if v else CROSS}</td>' for v in r["v"])
        note = f'<span class="note">{inline(r["note"])}</span>' if r.get("note") else ""
        rows += f'<tr class="{"me" if r.get("me") else ""}"><td>{inline(r["name"])}{note}</td>{cells}</tr>'
    return f'<div class="steps"><div class="st"><div class="tx">{lead}</div></div><table class="tbl">{head}{rows}</table></div>'

LAYOUTS = {"path": body_path, "matrix": body_matrix, "mizan": body_mizan, "quote": body_quote,
           "fatwa": body_fatwa, "decade": body_decade, "table": body_table}

def build(spec, fonts_css):
    th = spec.get("theme", "light"); acc = spec.get("accent", "#7A1E2A"); K = spec.get("auto_kashida", True)
    css = fonts_css + CSS_COMMON + LAYOUT_CSS + THEMES[th].replace("ACC", acc)
    bs = int(spec.get("_bs") or spec.get("body_size") or 34)  # 34px ≈ 12pt على جوال عرضه 390pt
    css += f".st p{{font-size:{bs}px}}.st blockquote{{font-size:{bs+5}px}}.st blockquote.hd{{font-size:{bs+1}px}}:root{{--pbs:{bs}px;--qbs:{bs+12}px;--dbs:{bs}px;--tbs:{bs+2}px}}"
    if spec.get("part") or spec.get("center", True):  # وسّط المحتوى عموديًا بدل ترك فراغ تحته
        css += ".page{display:flex;flex-direction:column}.mid{flex:1;display:flex;flex-direction:column;justify-content:center;padding-bottom:190px}"
    if spec.get("_compact"):  # مرحلة ضغط المسافات قبل التخلي عن «صورة واحدة = معنى كامل»
        css += (".steps{gap:26px}.grp{gap:20px}.gap{height:16px}.lead{margin-bottom:16px;font-size:32px}.mx{gap:10px;margin-bottom:22px;grid-template-columns:92px minmax(0,1fr) minmax(0,1fr)}.mx .ax{font-size:23px}"
                ".cell{padding:12px 16px 14px}.cell .ch{font-size:26px}.cell .cn{font-size:28px;margin-bottom:4px}.sub{margin-top:12px}"
                ".mid{padding-bottom:140px}h1{font-size:80px;line-height:1.6}.head{padding-top:60px}")
    deco = '<div class="fr"></div>' if th == "light" else '<div class="glow"></div>' + ARCH
    t = spec["title"]
    label = [kash(spec.get("series", "الخلاصة التيمية"), K), kash(spec.get("badge", "حاشية"), K)]
    if spec.get("section"): label.append(kash(spec["section"], K))
    if spec.get("part"): label.append(spec["part"])
    h = [f'<div class="head"><div class="medal"><small>{kash("الحلقة",K)}</small><b>{html.escape(spec["episode"])}</b></div>',
         '<div class="label"><b>' + label[0] + "</b>" + "".join(f"<i></i>{x}" for x in label[1:]) + "</div></div>",
         f'<h1><span class="l1">{kash(t[0],K)}</span>' + (f'<span class="l2">{kash(t[1],K)}</span>' if len(t) > 1 else "") + "</h1>"]
    if spec.get("subtitle"): h.append(f'<div class="sub">{kash(spec["subtitle"],K)}</div>')
    h.append('<div class="gap"></div><div class="mid">' + LAYOUTS[spec.get("layout", "path")](spec))
    if spec.get("continued"): h.append('<div class="cont">يتبع ←</div>')
    h.append("</div>")
    foot = "".join(f"<div>{inline(l)}</div>" for l in spec.get("footer", []))
    return (f'<!DOCTYPE html><html dir="rtl" lang="ar"><head><meta charset="utf-8"><style>{css}</style></head>'
            f'<body>{deco}<div class="page">{"".join(h)}<div class="foot">{foot}</div></div>{FIT_JS}</body></html>')

FIT_JS = """<script>window.__fit=()=>{const night=!!document.querySelector('svg.arch');
document.querySelectorAll('h1 span').forEach(s=>{const W=s.parentElement.clientWidth*(night?0.84:1);let f=parseFloat(getComputedStyle(s).fontSize);
while(s.getBoundingClientRect().width>W&&f>56){f-=2;s.style.fontSize=f+'px'}})}</script>"""

HARAKAT = r"[\u064B-\u0652]"

def norm(s, keep_harakat=False):
    """للمطابقة: يحذف التطويل والمسافات، والتشكيل (المسموح إضافته للإيضاح). الحروف والهمزات والترقيم تُفحص كلها."""
    s = s.replace("\u0640", "").replace("\u00a0", " ")
    if not keep_harakat: s = re.sub(HARAKAT, "", s)
    return re.sub(r"\s+", "", s)

def check_tight(png, geo, theme, scale=2, min_gap=4):
    """معيار «كل سطر ماخذ راحته»: بين كل سطرين متتاليين يلزم شريط أفقي خالٍ تمامًا من الحبر
    (نقاط وتشكيل وذيول وهمزات) بعرض العنصر كله، لا يقل عن min_gap بكسل CSS."""
    from PIL import Image
    from collections import Counter
    im = Image.open(png).convert("L"); W, H = im.size; px = im.load(); bad = []
    for g in geo:
        L = g["lines"]
        if len(L) < 2: continue
        x0, x1 = int((g["x"] + 8) * scale), int((g["x"] + g["w"] - 8) * scale)  # تجاوز الحدود والخطوط الجانبية
        y0, y1 = int(g["y"] * scale), min(H - 1, int((g["y"] + g["h"]) * scale))
        if x1 - x0 < 10: continue
        bg = Counter(px[x, y] // 8 for x in range(x0, x1, 7) for y in range(y0, y1, 7)).most_common(1)[0][0] * 8 + 4
        for k in range(1, len(L)):
            a, b = int((L[k] - 0.6 * g["lh"]) * scale), int((L[k] + 0.3 * g["lh"]) * scale)
            best = run = 0
            for y in range(max(0, a), min(H, b)):
                empty = not any(abs(px[x, y] - bg) > 70 for x in range(x0, x1, 2))
                run = run + 1 if empty else 0; best = max(best, run)
            if best < min_gap * scale:
                bad.append(f"«{g['txt']}…» بين السطر {k} و{k+1} (أوسع فراغ {best/scale:.0f}px)")
    return bad

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("spec"); ap.add_argument("out")
    ap.add_argument("--fonts", default="auto"); ap.add_argument("--source")
    a = ap.parse_args(); a.out = re.sub(r"\.(png|html)$", "", a.out)  # out.png أو out كلاهما مقبول
    spec = json.load(open(a.spec, encoding="utf-8"))
    fonts = find_fonts(a.fonts)
    from playwright.sync_api import sync_playwright
    JS = """()=>{const q=s=>document.querySelector(s).getBoundingClientRect();
          let min=99,who='';document.querySelectorAll('.page *').forEach(e=>{if(!e.childNodes.length)return;
            const has=[...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim());if(!has)return;
            const f=parseFloat(getComputedStyle(e).fontSize);if(f<min){min=f;who=e.textContent.slice(0,30)}});
          const fonts=[...document.fonts].filter(f=>f.status==='loaded').length, ferr=[...document.fonts].filter(f=>f.status==='error').length;
          let orph=[];document.querySelectorAll('.steps p,.steps blockquote').forEach(e=>{const rg=document.createRange();rg.selectNodeContents(e);
            const rs=[...rg.getClientRects()].filter(x=>x.width>2);if(!rs.length)return;
            const lines={};rs.forEach(x=>{const k=Math.round(x.top/8);lines[k]=lines[k]||{l:1e9,r:0};lines[k].l=Math.min(lines[k].l,x.left);lines[k].r=Math.max(lines[k].r,x.right)});
            const ks=Object.keys(lines).map(Number).sort((a,b)=>a-b);if(ks.length<2)return;const last=lines[ks[ks.length-1]];
            if((last.r-last.l)<e.getBoundingClientRect().width*0.13)orph.push(e.textContent.slice(-25))});
          const geo=[];document.querySelectorAll('h1,.sub,.lead,.steps p,.steps blockquote,.cell .ch,.stn .when,.stn .who,.dec .it span,.tbl td,.pan p,.qt,.foot div').forEach(e=>{
            const rg=document.createRange();rg.selectNodeContents(e);const rs=[...rg.getClientRects()].filter(x=>x.width>2&&x.height>2);
            const fs=parseFloat(getComputedStyle(e).fontSize);const tops=[...new Set(rs.map(x=>Math.round(x.top)))].sort((a,b)=>a-b);const lines=[];tops.forEach(t=>{if(!lines.length||t-lines[lines.length-1]>fs*0.6)lines.push(t)});
            const b=e.getBoundingClientRect();geo.push({sel:e.tagName+'.'+e.className,txt:e.textContent.trim().slice(0,22),x:b.left,y:b.top,w:b.width,h:b.height,lines,lh:parseFloat(getComputedStyle(e).fontSize)})});
          return {geo:geo,orphans:orph,steps_bottom:(document.querySelector('.cont')?q('.cont'):q('.steps')).bottom,foot_top:q('.foot').top,foot_bottom:q('.foot').bottom,min_font:min,min_who:who,
                  fonts_loaded:fonts,fonts_err:ferr,text:document.querySelector('.page').innerText}}"""
    # مقاس النص: إن لم يُحدَّد فأكبر مقاس بين 40 و34 يتسع مع فراغ 40px (الصور المقسومة تكبر تلقائيًا)
    base = [int(spec["body_size"])] if spec.get("body_size") else [40, 38, 36, 34, 32, 30]
    sizes = [(b_, False) for b_ in base] + [(b_, True) for b_ in base if b_ <= 34]  # ثم بضغط المسافات
    best = None
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={"width": 1080, "height": 1920}, device_scale_factor=2)
        for bs, comp in sizes:
            spec["_bs"] = bs; spec["_compact"] = comp
            open(a.out + ".html", "w", encoding="utf-8").write(build(spec, fonts))
            pg.goto("file://" + os.path.abspath(a.out + ".html")); pg.evaluate("document.fonts.ready"); pg.wait_for_timeout(400); pg.evaluate("window.__fit()")
            r = pg.evaluate(JS)
            fits = r["foot_top"] - r["steps_bottom"] >= 40
            if fits and not r["orphans"]: break
            if fits and best is None: best = (bs, comp)
        else:
            if best is not None and best != (bs, comp):  # لا مقاس بلا يتيمة: ارجع لأكبر مقاس متسع
                (bs, comp) = best; spec["_bs"] = bs; spec["_compact"] = comp
                open(a.out + ".html", "w", encoding="utf-8").write(build(spec, fonts))
                pg.goto("file://" + os.path.abspath(a.out + ".html")); pg.evaluate("document.fonts.ready"); pg.wait_for_timeout(400); pg.evaluate("window.__fit()")
                r = pg.evaluate(JS)
        print(f"مقاس النص: {bs}px" + (" (مع ضغط المسافات)" if spec.get("_compact") else ""))
        pg.screenshot(path=a.out + ".png", full_page=False); b.close()
    tight = check_tight(a.out + ".png", r["geo"], spec.get("theme", "light"))
    gap = r["foot_top"] - r["steps_bottom"]; ok = True
    print(f"الفراغ قبل التذييل: {gap:.0f}px", "✓" if gap >= 40 else "✗ (أقل من 40)"); ok &= gap >= 40
    lim = 1860 if spec.get("theme") == "night" else 1872
    print(f"أسفل التذييل: {r['foot_bottom']:.0f}px", "✓" if r["foot_bottom"] <= lim - 10 else "✗ يلامس الإطار"); ok &= r["foot_bottom"] <= lim - 10
    print(f"أصغر خط: {r['min_font']}px ({r['min_who']})", "✓" if r["min_font"] >= 19 else "✗"); ok &= r["min_font"] >= 19
    print("تلاصق الأسطر:", "✓ كل سطر له فراغ واضح" if not tight else "✗ " + " | ".join(tight)); ok &= not tight
    print("كلمات يتيمة:", "✓ لا يوجد" if not r["orphans"] else "⚠ " + " | ".join(r["orphans"]) + " — اكسر السطر يدويًا (\\n) أو غيّر المقاس")
    fok = r["fonts_err"] == 0 and r["fonts_loaded"] >= 3
    print("خطوط محمّلة:", r["fonts_loaded"], "✓" if fok else "✗ الخط لم يُحمَّل"); ok &= fok
    if a.source:
        pagen = norm(r["text"]); miss = []
        for para in [x for x in open(a.source, encoding="utf-8").read().split("\n\n") if x.strip()]:
            if norm(para) not in pagen: miss.append(para.strip()[:60])
        print("المطابقة الحرفية:", "✓" if not miss else "✗ غير مطابق: " + " | ".join(miss)); ok &= not miss
        src_words = set(re.sub("\u0640", "", open(a.source, encoding="utf-8").read()).split())
        added = sorted({w for w in re.sub("\u0640", "", r["text"]).split() if re.search(HARAKAT, w) and w not in src_words})
        if added: print("تشكيل مضاف للإيضاح (راجعه):", " ".join(added))
    print("النتيجة:", "صالح للتسليم" if ok else "يحتاج إصلاح")
    sys.exit(0 if ok else 2)

if __name__ == "__main__":
    main()
