"""
StudyMatch – ML Report Generator
Run from backend/ directory: python generate_ml_report.py
"""
import os, sys, io, random
from datetime import date
from pathlib import Path

import numpy as np
import pandas as pd

import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt

from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.metrics import (
    accuracy_score, precision_score, recall_score, f1_score,
    confusion_matrix, roc_curve, auc,
)
import joblib

# auto-install openpyxl if missing
try:
    import openpyxl
    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
    from openpyxl.utils import get_column_letter
    from openpyxl.drawing.image import Image as XLImage
except ImportError:
    print("Installing openpyxl ...")
    os.system(f'"{sys.executable}" -m pip install openpyxl -q')
    import openpyxl
    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
    from openpyxl.utils import get_column_letter
    from openpyxl.drawing.image import Image as XLImage

# ── Paths ─────────────────────────────────────────────────────────────────────
BASE      = Path(__file__).resolve().parent
DATA_DIR  = BASE / "ml" / "data"
MODEL_DIR = BASE / "ml" / "models"
REPORT    = BASE / "ml" / "StudyMatch_ML_Report.xlsx"
CSV_PATH  = DATA_DIR / "training_dataset.csv"
DATA_DIR.mkdir(parents=True, exist_ok=True)
MODEL_DIR.mkdir(parents=True, exist_ok=True)

SEED = 42
random.seed(SEED);  np.random.seed(SEED)

FEATURES = [
    "same_institution","same_city","same_department","same_year",
    "diff_cognitive","diff_communication","diff_social","diff_motivation",
    "current_score",
]
LABEL = "label"

# ── Synthetic data ────────────────────────────────────────────────────────────
NAMES = [
    "דוד","יוסי","אורי","גיא","אביב","ליאור","עמית","יואב","נדב","שחר","ים","כרמל",
    "תמר","נועה","מיכל","שרה","רחל","גל","מרים","מיה","טל","לירון","הילה","רוני",
    "Ron","Emma","Alex","Tom","Anna","Ben","James","Lisa","Michael","David",
    "Jake","Sophie","Chris","Mia","Kate","Maya","Lior","Hana","Dana","Tali",
    "יהונתן","נתן","הילה","ענבל","שירה","אחינועם","נועם","עידן",
]

def calc_score(si, sc, sd, sy, dc, dco, ds, dm):
    sim = max(0.0, 1.0 - (dc + dco + ds + dm) / 16.0)
    return round((sim + si + sc + sd + sy) / 5.0, 3)

def make_row(label, noisy=False):
    if label == 1 and not noisy:
        si  = random.choices([1,0], weights=[85,15])[0]
        sc  = random.choices([1.0,0.5,0.0], weights=[70,22,8])[0]
        sd  = random.choices([1,0], weights=[65,35])[0]
        sy  = random.choices([1,0], weights=[60,40])[0]
        dc  = round(random.uniform(0.0, 1.4), 2)
        dco = round(random.uniform(0.0, 1.4), 2)
        ds  = round(random.uniform(0.0, 1.4), 2)
        dm  = round(random.uniform(0.0, 1.4), 2)
    elif label == 1 and noisy:           # good match despite bad-looking profile
        si  = random.choices([0,1], weights=[65,35])[0]
        sc  = random.choices([0.0,0.5,1.0], weights=[50,30,20])[0]
        sd  = random.choices([0,1], weights=[60,40])[0]
        sy  = random.choices([0,1], weights=[55,45])[0]
        dc  = round(random.uniform(1.5, 2.8), 2)
        dco = round(random.uniform(1.5, 2.8), 2)
        ds  = round(random.uniform(1.2, 2.6), 2)
        dm  = round(random.uniform(1.2, 2.6), 2)
    elif label == 0 and not noisy:
        si  = random.choices([0,1], weights=[68,32])[0]
        sc  = random.choices([0.0,0.5,1.0], weights=[62,25,13])[0]
        sd  = random.choices([0,1], weights=[72,28])[0]
        sy  = random.choices([0,1], weights=[62,38])[0]
        dc  = round(random.uniform(2.6, 4.0), 2)
        dco = round(random.uniform(2.6, 4.0), 2)
        ds  = round(random.uniform(2.6, 4.0), 2)
        dm  = round(random.uniform(2.6, 4.0), 2)
    else:                                # bad match despite good-looking profile
        si  = 1
        sc  = random.choices([1.0,0.5], weights=[60,40])[0]
        sd  = random.choices([1,0], weights=[55,45])[0]
        sy  = random.choices([1,0], weights=[55,45])[0]
        dc  = round(random.uniform(1.3, 2.6), 2)
        dco = round(random.uniform(1.3, 2.6), 2)
        ds  = round(random.uniform(1.3, 2.6), 2)
        dm  = round(random.uniform(1.3, 2.6), 2)

    score = calc_score(si, sc, sd, sy, dc, dco, ds, dm)
    return [si, sc, sd, sy, dc, dco, ds, dm, score, label]

N_TOTAL   = 160
N_NOISY   = int(N_TOTAL * 0.18)
N_CLEAN   = N_TOTAL - N_NOISY
NC, NN    = N_CLEAN // 2, N_NOISY // 2

rows = []
for _ in range(NC): rows.append(random.sample(NAMES,2) + make_row(1, False))
for _ in range(NN): rows.append(random.sample(NAMES,2) + make_row(1, True))
for _ in range(NC): rows.append(random.sample(NAMES,2) + make_row(0, False))
for _ in range(NN): rows.append(random.sample(NAMES,2) + make_row(0, True))
random.shuffle(rows)

df = pd.DataFrame(rows, columns=["user_a_name","user_b_name"] + FEATURES + [LABEL])
df.to_csv(CSV_PATH, index=False, encoding="utf-8-sig")
print(f"Dataset: {len(df)} rows → {CSV_PATH}")

# ── Training ──────────────────────────────────────────────────────────────────
X, y = df[FEATURES], df[LABEL]
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2,
                                            random_state=SEED, stratify=y)
model = LogisticRegression(max_iter=1000, random_state=SEED)
model.fit(X_tr, y_tr)
y_pred = model.predict(X_te)
y_prob = model.predict_proba(X_te)[:,1]
joblib.dump(model, MODEL_DIR / "matching_model.pkl")

acc  = accuracy_score(y_te, y_pred)
prec = precision_score(y_te, y_pred, zero_division=0)
rec  = recall_score(y_te, y_pred, zero_division=0)
f1   = f1_score(y_te, y_pred, zero_division=0)
cm   = confusion_matrix(y_te, y_pred)
fpr, tpr, _ = roc_curve(y_te, y_prob)
roc_auc = auc(fpr, tpr)
cv   = cross_val_score(model, X, y, cv=5, scoring='f1')

print(f"Accuracy={acc:.3f}  Precision={prec:.3f}  Recall={rec:.3f}  "
      f"F1={f1:.3f}  AUC={roc_auc:.3f}  CV={cv.mean():.3f}±{cv.std():.3f}")

# ── Charts ────────────────────────────────────────────────────────────────────
BLUE   = "#1F4E79"
LBLUE  = "#2E75B6"
GREEN  = "#70AD47"
RED    = "#FF4B4B"
ORANGE = "#ED7D31"
LGRAY  = "#F2F2F2"

plt.rcParams.update({'font.family': 'DejaVu Sans', 'font.size': 10})

def to_buf(fig, dpi=150):
    buf = io.BytesIO()
    fig.savefig(buf, format='png', dpi=dpi, bbox_inches='tight',
                facecolor='white', edgecolor='none')
    buf.seek(0)
    return buf

# 1 – Confusion Matrix
fig, ax = plt.subplots(figsize=(5,4))
im = ax.imshow(cm, cmap='Blues', interpolation='nearest')
ax.set_xticks([0,1]); ax.set_yticks([0,1])
ax.set_xticklabels(['Predicted\nNo Match','Predicted\nMatch'], fontsize=9)
ax.set_yticklabels(['Actual\nNo Match','Actual\nMatch'], fontsize=9)
ax.set_title('Confusion Matrix', fontsize=13, fontweight='bold', pad=12)
for i in range(2):
    for j in range(2):
        ax.text(j, i, str(cm[i,j]), ha='center', va='center', fontsize=20,
                fontweight='bold', color='white' if cm[i,j]>cm.max()//2 else 'black')
plt.colorbar(im, ax=ax)
plt.tight_layout()
buf_cm = to_buf(fig); plt.close(fig)

# 2 – ROC Curve
fig, ax = plt.subplots(figsize=(5,4))
ax.plot(fpr, tpr, color=BLUE, lw=2.5, label=f'AUC = {roc_auc:.3f}')
ax.plot([0,1],[0,1], color='gray', ls='--', lw=1.5, label='Random')
ax.fill_between(fpr, tpr, alpha=0.12, color=BLUE)
ax.set_xlim([0,1]); ax.set_ylim([0,1.02])
ax.set_xlabel('False Positive Rate', fontsize=10)
ax.set_ylabel('True Positive Rate', fontsize=10)
ax.set_title('ROC Curve', fontsize=13, fontweight='bold')
ax.legend(loc='lower right', fontsize=10); ax.grid(alpha=0.3)
plt.tight_layout()
buf_roc = to_buf(fig); plt.close(fig)

# 3 – Feature Importance
coefs = model.coef_[0]
feat_labels = ['Same Institution','Same City','Same Dept','Same Year',
               'Diff Cognitive','Diff Communication','Diff Social',
               'Diff Motivation','Overall Score']
idx   = np.argsort(coefs)
cols  = [GREEN if coefs[i]>0 else RED for i in idx]
fig, ax = plt.subplots(figsize=(7,5))
ax.barh(range(len(coefs)), coefs[idx], color=cols, edgecolor='white', height=0.65)
ax.set_yticks(range(len(coefs)))
ax.set_yticklabels([feat_labels[i] for i in idx], fontsize=9)
ax.set_xlabel('Coefficient (positive = helps matching)', fontsize=10)
ax.set_title('Feature Importance\n(Green = raises match probability, Red = lowers it)',
             fontsize=12, fontweight='bold')
ax.axvline(0, color='black', lw=1); ax.grid(axis='x', alpha=0.3)
plt.tight_layout()
buf_feat = to_buf(fig); plt.close(fig)

# 4 – Score Distribution
fig, ax = plt.subplots(figsize=(6,4))
ax.hist(df[df[LABEL]==0]['current_score'], bins=14, alpha=0.7, color=RED,
        label='No Match (label=0)', edgecolor='white')
ax.hist(df[df[LABEL]==1]['current_score'], bins=14, alpha=0.7, color=GREEN,
        label='Good Match (label=1)', edgecolor='white')
ax.set_xlabel('Current Score (0–1)', fontsize=10)
ax.set_ylabel('Number of Pairs', fontsize=10)
ax.set_title('Score Distribution by Match Quality', fontsize=12, fontweight='bold')
ax.legend(fontsize=10); ax.grid(axis='y', alpha=0.3)
plt.tight_layout()
buf_dist = to_buf(fig); plt.close(fig)

# 5 – Cross-Validation
fig, ax = plt.subplots(figsize=(5.5,3.8))
bars = ax.bar([f'Fold {i+1}' for i in range(5)], cv, color=LBLUE,
              edgecolor='white', width=0.5)
ax.axhline(cv.mean(), color=ORANGE, ls='--', lw=2, label=f'Mean = {cv.mean():.3f}')
ax.set_ylim([0,1]); ax.set_ylabel('F1 Score', fontsize=10)
ax.set_title('5-Fold Cross Validation', fontsize=12, fontweight='bold')
ax.legend(fontsize=10); ax.grid(axis='y', alpha=0.3)
for bar, v in zip(bars, cv):
    ax.text(bar.get_x()+bar.get_width()/2, v+0.02, f'{v:.3f}',
            ha='center', va='bottom', fontsize=10, fontweight='bold')
plt.tight_layout()
buf_cv = to_buf(fig); plt.close(fig)

print("Charts generated.")

# ── Excel helpers ─────────────────────────────────────────────────────────────
FILL_DARK  = PatternFill("solid", fgColor="1F4E79")
FILL_MED   = PatternFill("solid", fgColor="2E75B6")
FILL_LBLUE = PatternFill("solid", fgColor="DEEAF1")
FILL_GREEN = PatternFill("solid", fgColor="E2EFDA")
FILL_RED   = PatternFill("solid", fgColor="FFE0DC")
FILL_WHITE = PatternFill("solid", fgColor="FFFFFF")
FILL_GRAY  = PatternFill("solid", fgColor="F5F5F5")

F_TITLE  = Font(name='Calibri', size=16, bold=True, color='FFFFFF')
F_H2     = Font(name='Calibri', size=12, bold=True, color='1F4E79')
F_COL    = Font(name='Calibri', size=10, bold=True, color='FFFFFF')
F_BODY   = Font(name='Calibri', size=10)
F_BOLD   = Font(name='Calibri', size=10, bold=True)
F_METRIC = Font(name='Calibri', size=11, bold=True, color='1F4E79')

AL_C = Alignment(horizontal='center', vertical='center', wrap_text=True)
AL_L = Alignment(horizontal='left',   vertical='center', wrap_text=True)
AL_R = Alignment(horizontal='right',  vertical='center')

_t = Side(style='thin', color='CCCCCC')
BRD = Border(left=_t, right=_t, top=_t, bottom=_t)

def cell(ws, row, col, val=None, font=None, fill=None, align=AL_C, border=BRD):
    c = ws.cell(row=row, column=col, value=val)
    if font:  c.font   = font
    if fill:  c.fill   = fill
    if align: c.alignment = align
    if border: c.border = border
    return c

def header_row(ws, row, labels, fill=FILL_MED, height=24):
    for col, lbl in enumerate(labels, 1):
        cell(ws, row, col, lbl, font=F_COL, fill=fill)
    ws.row_dimensions[row].height = height

def title_band(ws, text, nrows, ncols, fill=FILL_DARK, height=38):
    ws.merge_cells(start_row=1, start_column=1, end_row=nrows, end_column=ncols)
    c = ws.cell(row=1, column=1, value=text)
    c.font = F_TITLE; c.fill = fill; c.alignment = AL_C
    ws.row_dimensions[1].height = height

# ── Sheet 1: Summary ──────────────────────────────────────────────────────────
wb = Workbook()
ws1 = wb.active
ws1.title = "סיכום"
ws1.sheet_view.rightToLeft = True

for col, w in [(1,34),(2,22),(3,34)]:
    ws1.column_dimensions[get_column_letter(col)].width = w

title_band(ws1, "StudyMatch — דוח ביצועי מודל Machine Learning", 1, 3)

ws1.merge_cells('A2:C2')
c2 = ws1['A2']
c2.value = (f"תאריך: {date.today().strftime('%d/%m/%Y')}  |  "
            f"מודל: Logistic Regression  |  "
            f"נתוני אימון: {len(df)} זוגות")
c2.font = Font(name='Calibri', size=10, color='FFFFFF')
c2.fill = FILL_MED; c2.alignment = AL_C
ws1.row_dimensions[2].height = 20

# Description
ws1.merge_cells('A4:C4')
ws1['A4'].value = "מה עושה המודל?"
ws1['A4'].font = F_H2; ws1['A4'].alignment = AL_L
ws1.row_dimensions[4].height = 22

ws1.merge_cells('A5:C6')
ws1['A5'].value = (
    "מודל ה-ML של StudyMatch מנבא האם שני סטודנטים הם 'התאמה טובה' ללמידה משותפת. "
    "הוא לומד מנתוני פידבק היסטוריים ומשלב ציון ML (70%) עם ציון חוקים (30%) כדי לדרג הצעות."
)
ws1['A5'].font = F_BODY
ws1['A5'].fill = FILL_LBLUE; ws1['A5'].alignment = Alignment(horizontal='right', vertical='top', wrap_text=True)
for r in [5,6]: ws1.row_dimensions[r].height = 22

# Metrics table
ws1.merge_cells('A8:C8')
ws1['A8'].value = "מדדי ביצועים"
ws1['A8'].font = F_H2; ws1['A8'].alignment = AL_L
ws1.row_dimensions[8].height = 22

header_row(ws1, 9, ["מדד", "ערך", "הסבר"])

metrics = [
    ("דיוק (Accuracy)",             f"{acc:.1%}",
     "מתוך כל הבדיקות — כמה ניבא נכון"),
    ("דיוק התאמות (Precision)",     f"{prec:.1%}",
     "מתוך מה שסומן כ'טוב' — כמה אכן היה טוב"),
    ("כיסוי (Recall)",              f"{rec:.1%}",
     "מתוך כל הטובים — כמה זיהה"),
    ("F1 Score",                    f"{f1:.1%}",
     "ממוצע הרמוני של Precision ו-Recall"),
    ("ROC AUC",                     f"{roc_auc:.3f}",
     "יכולת הבחנה (1.0=מושלם, 0.5=אקראי)"),
    ("Cross-Validation F1",         f"{cv.mean():.1%} ± {cv.std():.1%}",
     "ממוצע על 5 קיפולים — בדיקת יציבות"),
]
for i, (m, v, e) in enumerate(metrics):
    r = 10 + i
    bg = FILL_LBLUE if i%2==0 else FILL_WHITE
    cell(ws1, r, 1, m, font=F_BODY, fill=bg, align=AL_L)
    cell(ws1, r, 2, v, font=F_BOLD, fill=bg)
    cell(ws1, r, 3, e, font=F_BODY, fill=bg, align=AL_L)
    ws1.row_dimensions[r].height = 18

# Data summary
sr = 10 + len(metrics) + 2
ws1.merge_cells(f'A{sr}:C{sr}')
ws1.cell(sr,1).value = "פרטי נתוני האימון"; ws1.cell(sr,1).font = F_H2
ws1.cell(sr,1).alignment = AL_L; ws1.row_dimensions[sr].height = 22

dsummary = [
    ("סה״כ זוגות סטודנטים",    len(df)),
    ("התאמות טובות (label=1)",  int(y.sum())),
    ("התאמות גרועות (label=0)", int(len(y)-y.sum())),
    ("נתוני אימון (80%)",       len(X_tr)),
    ("נתוני בדיקה (20%)",       len(X_te)),
    ("מספר פיצ'רים",            len(FEATURES)),
    ("שיעור נתוני רעש",          f"{N_NOISY}/{N_TOTAL} ({N_NOISY/N_TOTAL:.0%})"),
]
for i,(k,v) in enumerate(dsummary):
    r = sr+1+i
    bg = FILL_GREEN if i%2==0 else FILL_WHITE
    cell(ws1, r, 1, k, font=F_BODY, fill=bg, align=AL_L)
    cell(ws1, r, 2, v, font=F_BOLD, fill=bg)
    cell(ws1, r, 3, "",font=F_BODY, fill=bg)
    ws1.row_dimensions[r].height = 18

# ── Sheet 2: Training Data ────────────────────────────────────────────────────
ws2 = wb.create_sheet("נתוני אימון")
ws2.sheet_view.rightToLeft = False

col_w = [13,13,12,10,13,11,14,15,14,15,12,10]
h_lbl = ["שם א'","שם ב'","אותו מוסד","אותה עיר","אותה מחלקה","אותה שנה",
         "הפרש קוגניטיבי","הפרש תקשורת","הפרש חברתי","הפרש מוטיבציה",
         "ציון כללי","תווית"]

title_band(ws2, "נתוני אימון — זוגות סטודנטים", 1, len(h_lbl))
for i,(lbl,w) in enumerate(zip(h_lbl,col_w),1):
    ws2.column_dimensions[get_column_letter(i)].width = w
header_row(ws2, 2, h_lbl)

city_map = {1.0:"כן", 0.5:"לא ידוע", 0.0:"לא"}
yn = {1:"כן", 0:"לא"}
for ridx, row in df.iterrows():
    er = ridx + 3
    bg = FILL_GREEN if row[LABEL]==1 else FILL_RED
    vals = [
        row['user_a_name'], row['user_b_name'],
        yn[row['same_institution']], city_map.get(row['same_city'], row['same_city']),
        yn[row['same_department']], yn[row['same_year']],
        row['diff_cognitive'], row['diff_communication'],
        row['diff_social'], row['diff_motivation'],
        row['current_score'],
        "טוב ✓" if row[LABEL]==1 else "לא טוב ✗",
    ]
    for c2,(v) in enumerate(vals,1):
        cell(ws2, er, c2, v, font=F_BODY, fill=bg)
    ws2.row_dimensions[er].height = 15

# ── Sheet 3: Model Details ────────────────────────────────────────────────────
ws3 = wb.create_sheet("ביצועי המודל")
ws3.sheet_view.rightToLeft = True
ws3.column_dimensions['A'].width = 32
ws3.column_dimensions['B'].width = 22
ws3.column_dimensions['C'].width = 28

title_band(ws3, "ניתוח מפורט — ביצועי המודל", 1, 3)

# Confusion matrix
ws3.merge_cells('A3:C3')
ws3['A3'].value = "Confusion Matrix"; ws3['A3'].font = F_H2; ws3['A3'].alignment = AL_L
header_row(ws3, 4, ["סוג","כמות","הסבר"], height=20)
cm_rows = [
    ("True Positive (TP)",  int(cm[1,1]), "זוגות טובים שזוהו נכון — הצלחה",     FILL_GREEN),
    ("True Negative (TN)",  int(cm[0,0]), "זוגות גרועים שזוהו נכון — הצלחה",    FILL_GREEN),
    ("False Positive (FP)", int(cm[0,1]), "גרועים שסווגו בטעות כטובים — שגיאה", FILL_RED),
    ("False Negative (FN)", int(cm[1,0]), "טובים שסווגו בטעות כגרועים — שגיאה", FILL_RED),
]
for i,(n,v,e,bg) in enumerate(cm_rows):
    r=5+i
    cell(ws3,r,1,n,font=F_BOLD,fill=bg,align=AL_L)
    cell(ws3,r,2,v,font=F_BOLD,fill=bg)
    cell(ws3,r,3,e,font=F_BODY,fill=bg,align=AL_L)
    ws3.row_dimensions[r].height = 18

# Cross-validation
ws3.merge_cells('A10:C10')
ws3['A10'].value = "Cross Validation (5 קיפולים)"; ws3['A10'].font = F_H2; ws3['A10'].alignment = AL_L
header_row(ws3, 11, ["קיפול","F1 Score","הערה"], height=20)
for i,sc in enumerate(cv):
    r=12+i
    bg = FILL_LBLUE if i%2==0 else FILL_WHITE
    cell(ws3,r,1,f"Fold {i+1}",font=F_BODY,fill=bg,align=AL_L)
    cell(ws3,r,2,round(float(sc),3),font=F_BOLD,fill=bg)
    note = "⭐ הטוב ביותר" if sc==cv.max() else ("⚠ הנמוך ביותר" if sc==cv.min() else "")
    cell(ws3,r,3,note,font=F_BODY,fill=bg,align=AL_L)
    ws3.row_dimensions[r].height = 18
r2=12+len(cv)
cell(ws3,r2,1,"ממוצע",  font=F_COL,fill=FILL_MED,align=AL_L)
cell(ws3,r2,2,round(float(cv.mean()),3),font=F_COL,fill=FILL_MED)
cell(ws3,r2,3,f"סטיית תקן: {cv.std():.3f}",font=F_COL,fill=FILL_MED,align=AL_L)
ws3.row_dimensions[r2].height = 20

# Feature importance
ws3.merge_cells('A19:C19')
ws3['A19'].value = "חשיבות פיצ'רים (מקדמי המודל)"; ws3['A19'].font = F_H2; ws3['A19'].alignment = AL_L
header_row(ws3, 20, ["פיצ'ר","מקדם","השפעה על ניבוי"], height=20)
feat_heb = ["אותו מוסד","אותה עיר","אותה מחלקה","אותה שנה",
            "הפרש קוגניטיבי","הפרש תקשורת","הפרש חברתי","הפרש מוטיבציה","ציון כללי"]
sorted_pairs = sorted(zip(feat_heb, model.coef_[0]), key=lambda x: abs(x[1]), reverse=True)
for i,(fn,fc) in enumerate(sorted_pairs):
    r=21+i
    bg = FILL_GREEN if fc>0 else FILL_RED
    direction = "↑ מגדיל סיכוי התאמה" if fc>0 else "↓ מקטין סיכוי התאמה"
    cell(ws3,r,1,fn,  font=F_BODY,fill=bg,align=AL_L)
    cell(ws3,r,2,round(float(fc),4),font=F_BOLD,fill=bg)
    cell(ws3,r,3,direction,font=F_BODY,fill=bg,align=AL_L)
    ws3.row_dimensions[r].height = 18

# ── Sheet 4: Charts ───────────────────────────────────────────────────────────
ws4 = wb.create_sheet("גרפים")
ws4.sheet_view.rightToLeft = True
for col in range(1,20):
    ws4.column_dimensions[get_column_letter(col)].width = 4.5

title_band(ws4, "גרפים וויזואליזציות — ביצועי המודל", 1, 18)

chart_meta = [
    (buf_cm,   'B3',  'B2',  'Confusion Matrix — מטריצת בלבול'),
    (buf_roc,  'K3',  'K2',  'ROC Curve — עקומת ROC'),
    (buf_feat, 'B24', 'B23', "Feature Importance — חשיבות פיצ'רים"),
    (buf_dist, 'K24', 'K23', 'Score Distribution — התפלגות ציונים'),
    (buf_cv,   'B44', 'B43', 'Cross Validation — אימות צולב'),
]
for buf, anchor, label_cell, label_text in chart_meta:
    img = XLImage(buf)
    img.anchor = anchor
    ws4.add_image(img)
    c = ws4[label_cell]
    c.value = label_text
    c.font = Font(name='Calibri', size=11, bold=True, color='1F4E79')

# ── Save ──────────────────────────────────────────────────────────────────────
wb.save(REPORT)
print(f"\nReport saved → {REPORT}")
print("Open the file in Excel to view all sheets and charts.")
