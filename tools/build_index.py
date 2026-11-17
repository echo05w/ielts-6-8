import re, json, os
base = r"C:\Users\hasan.soliyev\ielts-6-8\knowledge"
books = ["mindset_foundation","mindset_level1","mindset_level2","mindset_level3"]
skill_re = re.compile(r"(READ|WRIT|LIST|SPEAK|VOCAB|GRAMMAR)", re.I)
unit_re = re.compile(r"^\W*UNIT\s*0?(\d{1,2})\b[:\s]*(.*)$", re.I)
result = {}
for b in books:
    text = open(os.path.join(base, "extracted", b + ".txt"), encoding="utf-8").read()
    parts = re.split(r"===== PAGE (\d+) =====", text)
    events = []  # (page, unit, skill_or_None, heading)
    for i in range(1, len(parts), 2):
        page = int(parts[i]); body = parts[i+1]
        if page <= 5:
            continue
        for line in body.splitlines():
            s = line.strip()
            m = unit_re.match(s)
            if not m or len(s) > 90:
                continue
            unit = int(m.group(1))
            rest = m.group(2)
            sk = skill_re.search(s)
            skill = None
            if sk:
                k = sk.group(1).upper()
                skill = {"READ":"reading","WRIT":"writing","LIST":"listening","SPEAK":"speaking","VOCAB":"vocabulary","GRAMMAR":"grammar"}[k]
            events.append((page, unit, skill, s))
    # dedupe sequential identical (page, unit, skill)
    seen = set(); ev = []
    for e in events:
        key = (e[0], e[1], e[2])
        if key in seen: continue
        seen.add(key); ev.append(e)
    sections = []
    for idx, (page, unit, skill, s) in enumerate(ev):
        if skill is None:
            continue
        # end = next event start page minus 1
        nxt = next((x[0] for x in ev[idx+1:] if x[0] > page), None)
        sections.append({"unit": unit, "skill": skill, "start_page": page, "end_page": (nxt - 1) if nxt else None, "heading_as_printed": s[:80]})
    result[b] = {"unit_headers": sorted({(e[1], e[0]) for e in ev if e[2] is None}), "sections": sections}
    print(b, "sections:", len(sections), "unit headers:", len({e[1] for e in ev if e[2] is None}))
os.makedirs(os.path.join(base, "index"), exist_ok=True)
json.dump(result, open(os.path.join(base, "index", "sections_raw.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
