import pymupdf, glob, os, json
d = r"C:\Users\hasan.soliyev\Downloads"
out = r"C:\Users\hasan.soliyev\ielts-6-8\knowledge"
books = {
 "MindSet for IELTS Foundation SB.pdf": ("mindset_foundation", "Mindset for IELTS Foundation", "Foundation (pre-Band 5)"),
 "Mindset For IELTS-Level 1.pdf": ("mindset_level1", "Mindset for IELTS Level 1", "Level 1"),
 "Mindset for IELTS Level 2.pdf": ("mindset_level2", "Mindset for IELTS Level 2", "Level 2"),
 "[@english_books_new] Mindset for IELTS Level 3 SB.pdf": ("mindset_level3", "Mindset for IELTS Level 3", "Level 3"),
}
index = {}
for fname, (slug, title, level) in books.items():
    path = os.path.join(d, fname)
    doc = pymupdf.open(path)
    pages = []
    with open(os.path.join(out, "extracted", slug + ".txt"), "w", encoding="utf-8") as fh:
        for i in range(len(doc)):
            t = doc[i].get_text("text")
            pages.append(len(t))
            fh.write(f"\n===== PAGE {i+1} =====\n")
            fh.write(t)
    toc = doc.get_toc(simple=True)
    with open(os.path.join(out, "toc", slug + ".json"), "w", encoding="utf-8") as fh:
        json.dump(toc, fh, ensure_ascii=False, indent=1)
    empty = sum(1 for p in pages if p < 20)
    index[slug] = {"source_file": fname, "title": title, "level": level, "pages": len(doc), "toc_entries": len(toc), "near_empty_pages": empty}
    print(slug, len(doc), "pages; toc", len(toc), "; near-empty", empty)
with open(os.path.join(out, "index.json"), "w", encoding="utf-8") as fh:
    json.dump(index, fh, ensure_ascii=False, indent=1)
