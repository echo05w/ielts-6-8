import json, os
base = r"C:\Users\hasan.soliyev\ielts-6-8"
idx = json.load(open(os.path.join(base, "knowledge", "index", "units.json"), encoding="utf-8"))
L2 = idx["books"]["mindset_level2"]["units"]
L3 = idx["books"]["mindset_level3"]["units"]
def sections_of(unit, book_units=None):
    refs = {s["skill"]: s["citation"] for s in unit["sections"]}
    # Fallback: a unit with no Listening pages borrows the nearest unit that has them.
    if "listening" not in refs and book_units:
        candidates = [u for u in book_units if any(s["skill"] == "listening" for s in u["sections"])]
        if candidates:
            nearest = min(candidates, key=lambda u: (abs(u["unit"] - unit["unit"]), u["unit"]))
            cit = next(s["citation"] for s in nearest["sections"] if s["skill"] == "listening")
            refs["listening"] = cit + f" (fallback: Unit {nearest['unit']} listening; this unit has none)"
    return refs
def phase(day):
    if day <= 30: return ("M1", "Foundation", "6.0-6.5")
    if day <= 60: return ("M2", "Accuracy", "6.5-7.0")
    if day <= 90: return ("M3", "Development", "7.0-7.5")
    if day <= 120: return ("M4", "Advanced performance", "7.5")
    if day <= 150: return ("M5", "Exam mastery", "7.5-8.0")
    return ("M6", "Final preparation", "8.0 target")
days = []
for d in range(1, 181):
    ph, phname, target = phase(d)
    if d <= 60:
        # Level 2 units: 8 units x 7 days = 56 days, then 4 review days (days 57-60)
        if d <= 56:
            u = L2[(d - 1) // 7]; slot = (d - 1) % 7
            src = {"book": "mindset_level2", "unit": u["unit"], "unit_title": u["title"], "refs": sections_of(u, L2)}
            kind = "unit_study"
        else:
            src = {"book": "mindset_level2", "unit": None, "unit_title": "Review and diagnostic checkpoint", "refs": {}}
            kind = "review"; slot = d - 57
    elif d <= 120:
        if d <= 116:
            u = L3[(d - 61) // 7]; slot = (d - 61) % 7
            src = {"book": "mindset_level3", "unit": u["unit"], "unit_title": u["title"], "refs": sections_of(u, L3)}
            kind = "unit_study"
        else:
            src = {"book": "mindset_level3", "unit": None, "unit_title": "Review and checkpoint", "refs": {}}
            kind = "review"; slot = d - 117
    else:
        # Mixed revision: cycle through Level 3 units; every 10th day a full mock simulation
        if d % 10 == 0:
            kind = "mock_exam"; src = {"book": None, "unit": None, "unit_title": "Full timed simulation (authored, see Mock Exam bank)", "refs": {}}
        else:
            u = L3[(d - 121) % 8]
            src = {"book": "mindset_level3", "unit": u["unit"], "unit_title": "Revision: " + u["title"], "refs": sections_of(u, L3)}
            kind = "revision"
        slot = None
    if d == 180:
        kind = "final_readiness"; src = {"book": None, "unit": None, "unit_title": "Final readiness assessment", "refs": {}}
    days.append({
        "day": d, "month": ph, "phase": phname, "phase_target_band": target, "kind": kind,
        "source_book": src["book"], "unit": src["unit"], "unit_title": src["unit_title"], "section_refs": src["refs"],
        "daily_plan_minutes": {"listening": 15, "reading": 15, "writing": 15, "speaking": 10, "vocabulary": 5},
        "speaking_required": True, "vocabulary_required": True,
    })
os.makedirs(os.path.join(base, "curriculum"), exist_ok=True)
json.dump({"programme": "IELTS 6 to 8 - 180 days", "daily_minutes": 60, "start_date": None, "days": days}, open(os.path.join(base, "curriculum", "programme_180.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
from collections import Counter
print(Counter(d["kind"] for d in days))
print(days[0]); print(days[60]); print(days[120]); print(days[179]["kind"])

