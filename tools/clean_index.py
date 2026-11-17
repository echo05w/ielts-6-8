import json, os
base = r"C:\Users\hasan.soliyev\ielts-6-8\knowledge"
raw = json.load(open(os.path.join(base, "index", "sections_raw.json"), encoding="utf-8"))
titles = {
 "mindset_level1": {1:"Relationships",2:"Places and buildings",3:"Education and employment",4:"Food and drink",5:"Consumerism",6:"Leisure time",7:"Fame and the media",8:"Natural world"},
 "mindset_level2": {1:"The man-made environment",2:"Leisure and education",3:"The news and media",4:"Travel and transport",5:"Business and work",6:"The natural environment",7:"Education systems",8:"Festivals and traditions"},
 "mindset_level3": {1:"Urban and rural life",2:"Health",3:"Art and architecture",4:"Finance and business",5:"History",6:"Science and technology",7:"Television, news and current affairs",8:"Culture"},
}
book_titles = {"mindset_level1":"Mindset for IELTS Level 1","mindset_level2":"Mindset for IELTS Level 2","mindset_level3":"Mindset for IELTS Level 3","mindset_foundation":"Mindset for IELTS Foundation"}
fix = {("mindset_level1",41):4, ("mindset_level2",31):3, ("mindset_level3",81):8}
out = {"note": "PDF page indices (1-based) from the downloaded PDFs; printed book page numbers may differ.", "books": {}}
for b, data in raw.items():
    if b not in titles:
        out["books"][b] = {"title": book_titles[b], "status": "not auto-indexed: layout differs; reference/review only"}
        continue
    secs = []
    for s in data["sections"]:
        u = fix.get((b, s["unit"]), s["unit"])
        if s["unit"] > 8: u = s["unit"] // 10
        secs.append({"unit": u, "skill": s["skill"], "start_page": s["start_page"], "end_page": s["end_page"]})
    # merge sections with same unit+skill: min start, max end
    merged = {}
    for s in secs:
        k = (s["unit"], s["skill"])
        if k not in merged: merged[k] = dict(s)
        else:
            merged[k]["start_page"] = min(merged[k]["start_page"], s["start_page"])
            e = [x for x in (merged[k]["end_page"], s["end_page"]) if x is not None]
            merged[k]["end_page"] = max(e) if e else None
    units = []
    for n in range(1, 9):
        ss = sorted([v for (u, sk), v in merged.items() if u == n], key=lambda x: x["start_page"])
        units.append({"unit": n, "title": titles[b][n], "sections": [{"skill": x["skill"], "pages": f"{x['start_page']}-{x['end_page']}", "citation": f"{book_titles[b]}, PDF pp. {x['start_page']}-{x['end_page']}"} for x in ss]})
    out["books"][b] = {"title": book_titles[b], "units": units, "status": "auto-indexed from extracted text; verify page ranges when authoring lessons"}
json.dump(out, open(os.path.join(base, "index", "units.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
for b in titles:
    print(b, [len(u["sections"]) for u in out["books"][b]["units"]])
