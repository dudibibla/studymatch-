"""
StudyMatch – User Profiles Excel Generator
Run from backend/ directory: python generate_profiles_excel.py
"""
import os, sys, random
from pathlib import Path
from datetime import date

import pandas as pd

try:
    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
    from openpyxl.utils import get_column_letter
except ImportError:
    print("Installing openpyxl ...")
    os.system(f'"{sys.executable}" -m pip install openpyxl -q')
    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
    from openpyxl.utils import get_column_letter

# ── Paths ──────────────────────────────────────────────────────────────────────
BASE     = Path(__file__).resolve().parent
CSV_PATH = BASE / "ml" / "data" / "training_dataset.csv"
REPORT   = BASE / "ml" / "StudyMatch_Profiles.xlsx"

# ── Profile data pools (same as seed_demo_users) ──────────────────────────────
INSTITUTIONS = [
    "אוניברסיטת תל אביב",
    "אוניברסיטת בר-אילן",
    "הטכניון — מכון טכנולוגי לישראל",
    "האוניברסיטה העברית בירושלים",
    "אוניברסיטת חיפה",
    "אוניברסיטת בן-גוריון בנגב",
]
DEPARTMENTS = [
    "מדעי המחשב", "הנדסת תוכנה", "ניהול עסקים",
    "משפטים", "פסיכולוגיה", "כלכלה",
    "ביולוגיה", "מתמטיקה ופיזיקה",
]
CITIES = [
    "תל אביב", "ירושלים", "חיפה", "באר שבע",
    "רמת גן", "פתח תקווה", "הרצליה", "ראשון לציון",
]
YEARS   = ["שנה א'", "שנה ב'", "שנה ג'", "שנה ד'"]
DEGREES = ["תואר ראשון", "תואר שני"]

STYLE_LABELS = {
    (1.0, 2.0): "נמוך",
    (2.0, 3.0): "בינוני-נמוך",
    (3.0, 4.0): "בינוני-גבוה",
    (4.0, 5.1): "גבוה",
}

def style_label(val):
    for (lo, hi), lbl in STYLE_LABELS.items():
        if lo <= val < hi:
            return lbl
    return str(val)

def make_profile(name):
    rng = random.Random(sum(ord(c) for c in name))
    return {
        "שם":             name,
        "עיר":            rng.choice(CITIES),
        "מוסד לימודים":   rng.choice(INSTITUTIONS),
        "תחום לימוד":     rng.choice(DEPARTMENTS),
        "שנת לימוד":      rng.choice(YEARS),
        "סוג תואר":       rng.choice(DEGREES),
        "סגנון קוגניטיבי":  round(rng.uniform(1.5, 4.8), 2),
        "סגנון תקשורת":     round(rng.uniform(1.5, 4.8), 2),
        "סגנון חברתי":      round(rng.uniform(1.5, 4.8), 2),
        "מוטיבציה":         round(rng.uniform(1.5, 4.8), 2),
        "מייל":           f"demo_{name.replace(' ', '_')}@demo.studymatch.com",
        "סיסמה":          "Demo1234!",
    }

# ── Load CSV ───────────────────────────────────────────────────────────────────
if not CSV_PATH.exists():
    print(f"ERROR: CSV not found at {CSV_PATH}")
    sys.exit(1)

df = pd.read_csv(CSV_PATH)
all_names = sorted(set(df["user_a_name"].tolist() + df["user_b_name"].tolist()))
profiles  = [make_profile(n) for n in all_names]
print(f"Loaded {len(all_names)} unique users from {len(df)} pairs.")

# ── Style constants (same palette as ML report) ───────────────────────────────
FILL_DARK  = PatternFill("solid", fgColor="1F4E79")
FILL_MED   = PatternFill("solid", fgColor="2E75B6")
FILL_LBLUE = PatternFill("solid", fgColor="DEEAF1")
FILL_GREEN = PatternFill("solid", fgColor="E2EFDA")
FILL_RED   = PatternFill("solid", fgColor="FFE0DC")
FILL_WHITE = PatternFill("solid", fgColor="FFFFFF")
FILL_GRAY  = PatternFill("solid", fgColor="F5F5F5")
FILL_GOLD  = PatternFill("solid", fgColor="FFF2CC")

F_TITLE  = Font(name='Calibri', size=16, bold=True,  color='FFFFFF')
F_H2     = Font(name='Calibri', size=12, bold=True,  color='1F4E79')
F_COL    = Font(name='Calibri', size=10, bold=True,  color='FFFFFF')
F_BODY   = Font(name='Calibri', size=10)
F_BOLD   = Font(name='Calibri', size=10, bold=True)
F_SMALL  = Font(name='Calibri', size=9,  color='555555')

AL_C = Alignment(horizontal='center', vertical='center', wrap_text=True)
AL_L = Alignment(horizontal='left',   vertical='center', wrap_text=True)
AL_R = Alignment(horizontal='right',  vertical='center')

_t  = Side(style='thin',   color='CCCCCC')
_th = Side(style='medium', color='2E75B6')
BRD  = Border(left=_t, right=_t, top=_t, bottom=_t)
BRDH = Border(left=_th, right=_th, top=_th, bottom=_th)

def xcell(ws, row, col, val=None, font=None, fill=None, align=AL_C, border=BRD):
    c = ws.cell(row=row, column=col, value=val)
    if font:   c.font      = font
    if fill:   c.fill      = fill
    if align:  c.alignment = align
    if border: c.border    = border
    return c

def title_band(ws, text, ncols, height=40):
    ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=ncols)
    c = ws.cell(row=1, column=1, value=text)
    c.font = F_TITLE; c.fill = FILL_DARK; c.alignment = AL_C
    ws.row_dimensions[1].height = height

def sub_band(ws, text, row, ncols, height=22):
    ws.merge_cells(start_row=row, start_column=1, end_row=row, end_column=ncols)
    c = ws.cell(row=row, column=1, value=text)
    c.font = Font(name='Calibri', size=10, color='FFFFFF')
    c.fill = FILL_MED; c.alignment = AL_C
    ws.row_dimensions[row].height = height

def header_row(ws, row, labels, fill=FILL_MED, height=24):
    for col, lbl in enumerate(labels, 1):
        xcell(ws, row, col, lbl, font=F_COL, fill=fill)
    ws.row_dimensions[row].height = height

# ── Workbook ───────────────────────────────────────────────────────────────────
wb = Workbook()

# ══════════════════════════════════════════════════════════════════════════════
# Sheet 1 — User Profiles
# ══════════════════════════════════════════════════════════════════════════════
ws1 = wb.active
ws1.title = "פרופילי משתמשים"
ws1.sheet_view.rightToLeft = True

COLS = ["שם", "עיר", "מוסד לימודים", "תחום לימוד", "שנת לימוד", "סוג תואר",
        "קוגניטיבי", "תקשורת", "חברתי", "מוטיבציה", "מייל", "סיסמה"]
WIDTHS = [14, 14, 32, 20, 12, 16, 14, 13, 12, 13, 36, 13]

for i, (lbl, w) in enumerate(zip(COLS, WIDTHS), 1):
    ws1.column_dimensions[get_column_letter(i)].width = w

title_band(ws1, f"StudyMatch — פרופילי משתמשי דמו  |  {date.today().strftime('%d/%m/%Y')}", len(COLS))
sub_band(ws1, f"סה\"כ {len(profiles)} משתמשים | מייל: demo_שם@demo.studymatch.com | סיסמה: Demo1234!", 2, len(COLS))

header_row(ws1, 3, COLS)

for i, p in enumerate(profiles):
    r   = i + 4
    bg  = FILL_LBLUE if i % 2 == 0 else FILL_WHITE
    row_vals = [
        p["שם"], p["עיר"], p["מוסד לימודים"], p["תחום לימוד"],
        p["שנת לימוד"], p["סוג תואר"],
        p["סגנון קוגניטיבי"], p["סגנון תקשורת"],
        p["סגנון חברתי"], p["מוטיבציה"],
        p["מייל"], p["סיסמה"],
    ]
    for col, val in enumerate(row_vals, 1):
        xcell(ws1, r, col, val, font=F_BODY, fill=bg, align=AL_L if col in (1,3,4,11) else AL_C)
    ws1.row_dimensions[r].height = 16

# Freeze header rows
ws1.freeze_panes = "A4"

# ══════════════════════════════════════════════════════════════════════════════
# Sheet 2 — Match Pairs
# ══════════════════════════════════════════════════════════════════════════════
ws2 = wb.create_sheet("זוגות התאמה")
ws2.sheet_view.rightToLeft = True

PAIR_COLS = ["#", "משתמש א'", "משתמש ב'", "אותו מוסד", "אותה עיר",
             "אותה מחלקה", "אותה שנה", "הפרש קוגניטיבי", "הפרש תקשורת",
             "הפרש חברתי", "הפרש מוטיבציה", "ציון כללי", "תגית התאמה"]
PAIR_W = [5, 13, 13, 12, 10, 14, 11, 17, 15, 13, 16, 13, 14]

for i, (lbl, w) in enumerate(zip(PAIR_COLS, PAIR_W), 1):
    ws2.column_dimensions[get_column_letter(i)].width = w

title_band(ws2, f"StudyMatch — זוגות אימון  |  {len(df)} זוגות", len(PAIR_COLS))
sub_band(ws2, "ירוק = התאמה טובה (label=1)  |  אדום = לא מתאימים (label=0)", 2, len(PAIR_COLS))
header_row(ws2, 3, PAIR_COLS)

city_map = {1.0: "כן", 0.5: "חלקי", 0.0: "לא"}
yn       = {1: "כן", 0: "לא"}

for i, row in df.iterrows():
    r  = i + 4
    lbl = int(row["label"])
    bg  = FILL_GREEN if lbl == 1 else FILL_RED
    vals = [
        i + 1,
        row["user_a_name"], row["user_b_name"],
        yn[int(row["same_institution"])],
        city_map.get(row["same_city"], row["same_city"]),
        yn[int(row["same_department"])],
        yn[int(row["same_year"])],
        row["diff_cognitive"], row["diff_communication"],
        row["diff_social"],    row["diff_motivation"],
        row["current_score"],
        "התאמה טובה ✓" if lbl == 1 else "לא מתאים ✗",
    ]
    for col, val in enumerate(vals, 1):
        xcell(ws2, r, col, val, font=F_BODY, fill=bg,
              align=AL_L if col in (2, 3) else AL_C)
    ws2.row_dimensions[r].height = 15

ws2.freeze_panes = "A4"

# ══════════════════════════════════════════════════════════════════════════════
# Sheet 3 — Statistics
# ══════════════════════════════════════════════════════════════════════════════
ws3 = wb.create_sheet("סטטיסטיקות")
ws3.sheet_view.rightToLeft = True
ws3.column_dimensions['A'].width = 30
ws3.column_dimensions['B'].width = 20
ws3.column_dimensions['C'].width = 30
ws3.column_dimensions['D'].width = 20

title_band(ws3, "StudyMatch — סטטיסטיקות משתמשי דמו", 4)

def stat_section(ws, start_row, title, rows_data):
    ws.merge_cells(start_row=start_row, start_column=1, end_row=start_row, end_column=4)
    c = ws.cell(start_row, 1, title)
    c.font = F_H2; c.alignment = AL_L
    ws.row_dimensions[start_row].height = 24
    header_row(ws, start_row + 1, ["קטגוריה", "כמות", "קטגוריה", "כמות"], height=20)
    for i, (k, v, k2, v2) in enumerate(rows_data):
        r = start_row + 2 + i
        bg = FILL_LBLUE if i % 2 == 0 else FILL_WHITE
        xcell(ws, r, 1, k,  font=F_BODY, fill=bg, align=AL_L)
        xcell(ws, r, 2, v,  font=F_BOLD, fill=bg)
        xcell(ws, r, 3, k2, font=F_BODY, fill=bg, align=AL_L)
        xcell(ws, r, 4, v2, font=F_BOLD, fill=bg)
        ws.row_dimensions[r].height = 17
    return start_row + 2 + len(rows_data) + 1

prof_df = pd.DataFrame(profiles)

city_counts  = prof_df["עיר"].value_counts()
inst_counts  = prof_df["מוסד לימודים"].value_counts()
dept_counts  = prof_df["תחום לימוד"].value_counts()
year_counts  = prof_df["שנת לימוד"].value_counts()
deg_counts   = prof_df["סוג תואר"].value_counts()

# Section: Cities
city_pairs = list(zip(city_counts.index, city_counts.values))
city_rows  = [(city_pairs[i][0], city_pairs[i][1],
               city_pairs[i+1][0] if i+1 < len(city_pairs) else "",
               city_pairs[i+1][1] if i+1 < len(city_pairs) else "")
              for i in range(0, len(city_pairs), 2)]
next_row = stat_section(ws3, 3, "התפלגות לפי עיר", city_rows)

# Section: Institutions
inst_pairs = list(zip(inst_counts.index, inst_counts.values))
inst_rows  = [(inst_pairs[i][0], inst_pairs[i][1],
               inst_pairs[i+1][0] if i+1 < len(inst_pairs) else "",
               inst_pairs[i+1][1] if i+1 < len(inst_pairs) else "")
              for i in range(0, len(inst_pairs), 2)]
next_row = stat_section(ws3, next_row, "התפלגות לפי מוסד לימודים", inst_rows)

# Section: Departments
dept_pairs = list(zip(dept_counts.index, dept_counts.values))
dept_rows  = [(dept_pairs[i][0], dept_pairs[i][1],
               dept_pairs[i+1][0] if i+1 < len(dept_pairs) else "",
               dept_pairs[i+1][1] if i+1 < len(dept_pairs) else "")
              for i in range(0, len(dept_pairs), 2)]
next_row = stat_section(ws3, next_row, "התפלגות לפי תחום לימוד", dept_rows)

# Section: Year + Degree side by side
mixed = []
year_list = list(zip(year_counts.index, year_counts.values))
deg_list  = list(zip(deg_counts.index,  deg_counts.values))
max_len   = max(len(year_list), len(deg_list))
for i in range(max_len):
    k1 = year_list[i][0] if i < len(year_list) else ""
    v1 = year_list[i][1] if i < len(year_list) else ""
    k2 = deg_list[i][0]  if i < len(deg_list)  else ""
    v2 = deg_list[i][1]  if i < len(deg_list)  else ""
    mixed.append((k1, v1, k2, v2))
stat_section(ws3, next_row, "שנת לימוד  |  סוג תואר", mixed)

# ── Save ───────────────────────────────────────────────────────────────────────
wb.save(REPORT)
print(f"\nReport saved: {REPORT}")
print(f"  Sheet 1: {len(profiles)} user profiles")
print(f"  Sheet 2: {len(df)} match pairs")
print(f"  Sheet 3: distribution statistics")
print("Open the file in Excel to view all sheets.")
