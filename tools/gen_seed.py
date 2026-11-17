import json, os
base = r"C:\Users\hasan.soliyev\ielts-6-8"
prog = json.load(open(os.path.join(base, "curriculum", "programme_180.json"), encoding="utf-8"))
def q(v):
    if v is None: return "null"
    return "'" + str(v).replace("'", "''") + "'"
rows = []
for d in prog["days"]:
    refs = json.dumps(d["section_refs"], ensure_ascii=False)
    rows.append(f"  ({d['day']}, {q(d['month'])}, {q(d['phase'])}, {q(d['phase_target_band'])}, {q(d['kind'])}, {q(d['source_book'])}, {q(d['unit'])}, {q(d['unit_title'])}, {q(refs)}::jsonb)")
sql = ("-- 0002: curriculum reference data generated from curriculum/programme_180.json\n"
       "-- Regenerate with tools/gen_curriculum.py (do not hand-edit).\n"
       "insert into public.curriculum_days (day_number, month_code, phase_name, phase_target_band, day_kind, source_book, unit_number, unit_title, section_refs) values\n"
       + ",\n".join(rows) +
       "\non conflict (day_number) do update set month_code = excluded.month_code, phase_name = excluded.phase_name,\n"
       "  phase_target_band = excluded.phase_target_band, day_kind = excluded.day_kind, source_book = excluded.source_book,\n"
       "  unit_number = excluded.unit_number, unit_title = excluded.unit_title, section_refs = excluded.section_refs;\n")
os.makedirs(os.path.join(base, "supabase", "migrations"), exist_ok=True)
open(os.path.join(base, "supabase", "migrations", "0002_seed_curriculum.sql"), "w", encoding="utf-8").write(sql)
admin = """-- Bootstrap the first administrator. Run ONCE in the Supabase SQL editor after
-- replacing the placeholder. Do not commit a real address to the repository.
--   1) insert the approved email (lower case)
--   2) sign in with Google once (the before-user-created hook allows the approved email)
--   3) promote the profile:
--      update public.user_profiles set role = 'admin'
--      where id = (select id from auth.users where email = '<ADMIN_EMAIL_LOWERCASE>');

insert into public.allowed_emails (email, note)
values ('<ADMIN_EMAIL_LOWERCASE>', 'administrator')
on conflict (email) do update set revoked_at = null;
"""
open(os.path.join(base, "supabase", "seed_admin.template.sql"), "w", encoding="utf-8").write(admin)
print("rows:", len(rows), "bytes:", len(sql))
