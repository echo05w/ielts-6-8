"""
RLS and migration test against a real PostgreSQL server.

Simulates the parts of Supabase the migrations depend on (roles, the auth schema,
auth.uid()/auth.jwt()) so that the policies can be exercised locally, then runs
every assertion as the `authenticated` or `anon` role, exactly as PostgREST would.

Run:  python -I tools/test_rls.py
Requires: pip install pgserver "psycopg[binary]"
"""
import os
import sys
import uuid
import json
import pgserver
import psycopg

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
MIGRATIONS = [
    os.path.join(ROOT, "supabase", "migrations", "0001_init.sql"),
    os.path.join(ROOT, "supabase", "migrations", "0002_seed_curriculum.sql"),
    os.path.join(ROOT, "supabase", "migrations", "0003_activity_workspace.sql"),
    os.path.join(ROOT, "supabase", "migrations", "0004_reading_vocabulary.sql"),
    os.path.join(ROOT, "supabase", "migrations", "0005_friends.sql"),
    os.path.join(ROOT, "supabase", "migrations", "0006_leaderboard.sql"),
    os.path.join(ROOT, "supabase", "migrations", "0007_messaging.sql"),
    os.path.join(ROOT, "supabase", "migrations", "0008_admin.sql"),
    os.path.join(ROOT, "supabase", "migrations", "0009_rooms_achievements.sql"),
    os.path.join(ROOT, "supabase", "migrations", "0010_realtime_messages.sql"),
    os.path.join(ROOT, "supabase", "migrations", "0011_diagnostic.sql"),
    os.path.join(ROOT, "supabase", "migrations", "0012_privacy_toggles.sql"),
    os.path.join(ROOT, "supabase", "migrations", "0013_ai_feedback.sql"),
    os.path.join(ROOT, "supabase", "migrations", "0014_call_hangup.sql"),
    os.path.join(ROOT, "supabase", "migrations", "0015_telegram.sql"),
    os.path.join(ROOT, "supabase", "migrations", "0016_mistakes.sql"),
    os.path.join(ROOT, "supabase", "migrations", "0017_mock_and_writing_errors.sql"),
    os.path.join(ROOT, "supabase", "migrations", "0018_bob_chat.sql"),
    os.path.join(ROOT, "supabase", "migrations", "0019_bot_features.sql"),
    os.path.join(ROOT, "supabase", "migrations", "0020_avatars.sql"),
    os.path.join(ROOT, "supabase", "migrations", "0021_daily_hours.sql"),
]

DATA_DIR = os.path.join(os.environ.get("TEMP", r"C:\Temp"), "ielts_pg_data")
srv = pgserver.get_server(DATA_DIR, cleanup_mode=None)
host_port = srv.get_uri().split("@")[-1].split("/")[0]
host, port = host_port.split(":")
DSN = f"host={host} port={port} user=postgres dbname=postgres connect_timeout=10"

passed, failed = [], []


def check(name, cond, detail=""):
    (passed if cond else failed).append(name + (f" -- {detail}" if detail and not cond else ""))
    print(("PASS " if cond else "FAIL ") + name + ("" if cond else f"  [{detail}]"))


conn = psycopg.connect(DSN, autocommit=True)
cur = conn.cursor()

# Fresh database each run.
cur.execute("drop database if exists ielts_test")
cur.execute("create database ielts_test")
conn.close()
conn = psycopg.connect(DSN.replace("dbname=postgres", "dbname=ielts_test"), autocommit=True)
cur = conn.cursor()

# ---- Supabase-like environment ---------------------------------------------
cur.execute("""
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'supabase_auth_admin') then create role supabase_auth_admin nologin; end if;
end $$;
create schema if not exists auth;
create table auth.users (
  id uuid primary key,
  email text,
  raw_user_meta_data jsonb default '{}'::jsonb
);
create or replace function auth.jwt() returns jsonb language sql stable as $$
  select coalesce(nullif(current_setting('request.jwt.claims', true), ''), '{}')::jsonb
$$;
create or replace function auth.uid() returns uuid language sql stable as $$
  select nullif(auth.jwt() ->> 'sub', '')::uuid
$$;
grant usage on schema public, auth to anon, authenticated;
grant usage on schema auth to supabase_auth_admin;
grant select on auth.users to supabase_auth_admin;
""")

# ---- Apply migrations -----------------------------------------------------
for path in MIGRATIONS:
    with open(path, encoding="utf-8") as fh:
        cur.execute(fh.read())
print("migrations applied:", [os.path.basename(p) for p in MIGRATIONS])

# Grant table access the way Supabase default privileges do for the API roles.
cur.execute("""
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on all tables in schema public to anon;
grant execute on all functions in schema public to authenticated, anon;
""")
# Restore the design: anon gets nothing sensitive.
cur.execute("revoke all on public.allowed_emails from anon, authenticated")
cur.execute("revoke all on public.friend_cards from anon")
cur.execute("grant select on public.friend_cards to authenticated")

# ---- Fixtures (inserted as superuser, the way the auth system would) --------
A = str(uuid.uuid4())  # approved learner
B = str(uuid.uuid4())  # approved learner, friend of A
C = str(uuid.uuid4())  # NOT approved
D = str(uuid.uuid4())  # approved then revoked
for uid, email in [(A, "alice@example.com"), (B, "bob@example.com"), (C, "mallory@example.com"), (D, "dave@example.com")]:
    cur.execute("insert into auth.users (id, email, raw_user_meta_data) values (%s, %s, %s)",
                (uid, email, json.dumps({"full_name": email.split("@")[0].title()})))
cur.execute("""insert into public.allowed_emails (email, note) values
  ('alice@example.com','learner'), ('bob@example.com','learner'), ('dave@example.com','learner')""")
cur.execute("update public.allowed_emails set revoked_at = now() where email = 'dave@example.com'")

# Trigger should have created profiles/privacy/programme rows for every auth user.
cur.execute("select count(*) from public.user_profiles")
check("trigger creates profile for each auth user", cur.fetchone()[0] == 4)

def as_user(uid, email):
    """Run subsequent statements as the authenticated role with JWT claims set."""
    claims = json.dumps({"sub": uid, "email": email, "role": "authenticated"})
    cur.execute("set role authenticated")
    cur.execute("select set_config('request.jwt.claims', %s, false)", (claims,))

def as_anon():
    cur.execute("set role anon")
    cur.execute("select set_config('request.jwt.claims', '{}', false)")

def reset_role():
    """Back to the admin role with no user context (like the SQL editor or service role)."""
    cur.execute("reset role")
    cur.execute("select set_config('request.jwt.claims', '', false)")

# ---- Membership and isolation ---------------------------------------------
as_user(A, "alice@example.com")
cur.execute("select id from public.user_profiles")
rows = [r[0] for r in cur.fetchall()]
check("approved learner sees only own profile", rows == [uuid.UUID(A)], f"rows={rows}")

cur.execute("update public.user_profiles set display_name = 'hacked' where id = %s", (B,))
check("cannot update another learner's profile (0 rows)", cur.rowcount == 0, f"rowcount={cur.rowcount}")

try:
    cur.execute("insert into public.activity_completions (user_id, day_number, activity, status, completed_at) values (%s, 1, 'listening', 'completed', now())", (B,))
    check("cannot insert completion for another learner", False, "insert succeeded")
except psycopg.Error:
    check("cannot insert completion for another learner", True)
    conn.rollback(); cur = conn.cursor()
    as_user(A, "alice@example.com")

cur.execute("insert into public.activity_completions (user_id, day_number, activity, status, completed_at) values (%s, 1, 'listening', 'completed', now())", (A,))
check("learner can record own completion", cur.rowcount == 1)

# Completion rule: status completed requires completed_at (table CHECK).
try:
    cur.execute("insert into public.activity_completions (user_id, day_number, activity, status) values (%s, 2, 'reading', 'completed')", (A,))
    check("completed status requires completed_at", False, "insert succeeded")
except psycopg.Error:
    check("completed status requires completed_at", True)
    conn.rollback(); cur = conn.cursor()
    as_user(A, "alice@example.com")

cur.execute("select count(*) from public.curriculum_days")
check("approved learner can read the 180-day curriculum", cur.fetchone()[0] == 180)

as_user(C, "mallory@example.com")
cur.execute("select count(*) from public.user_profiles")
check("unapproved account sees no profiles", cur.fetchone()[0] == 0)
cur.execute("select count(*) from public.curriculum_days")
check("unapproved account sees no curriculum", cur.fetchone()[0] == 0)
cur.execute("select public.is_member()")
check("is_member() is false for unapproved account", cur.fetchone()[0] is False)

as_user(D, "dave@example.com")
cur.execute("select public.is_member()")
check("is_member() is false after revocation", cur.fetchone()[0] is False)
cur.execute("select count(*) from public.user_profiles")
check("revoked account sees no profiles", cur.fetchone()[0] == 0)

as_anon()
cur.execute("select count(*) from public.user_profiles")
check("anonymous role sees no profiles", cur.fetchone()[0] == 0)
try:
    cur.execute("select * from public.allowed_emails")
    check("anonymous role cannot read allowed_emails", False, "select succeeded")
except psycopg.Error:
    check("anonymous role cannot read allowed_emails", True)
    conn.rollback(); cur = conn.cursor()
reset_role()

# ---- Allowlist: unapproved accounts cannot be created (auth hook) ----------
cur.execute("select public.hook_before_user_created(%s::jsonb)", (json.dumps({"user": {"email": "mallory@example.com"}}),))
hook_denied = cur.fetchone()[0]
check("auth hook rejects unapproved email", "error" in hook_denied and hook_denied["error"]["http_code"] == 403, str(hook_denied))
cur.execute("select public.hook_before_user_created(%s::jsonb)", (json.dumps({"user": {"email": "alice@example.com"}}),))
check("auth hook allows approved email", cur.fetchone()[0] == {})

# ---- Friendships and shared cards -----------------------------------------
as_user(A, "alice@example.com")
cur.execute("insert into public.friendships (requester_id, addressee_id) values (%s, %s)", (A, B))
check("learner can send a friend request", cur.rowcount == 1)

try:
    cur.execute("insert into public.friendships (requester_id, addressee_id, status) values (%s, %s, 'accepted')", (B, A))
    check("cannot create a pre-accepted friendship for someone else", False, "insert succeeded")
except psycopg.Error:
    check("cannot create a pre-accepted friendship for someone else", True)
    conn.rollback(); cur = conn.cursor()
    as_user(A, "alice@example.com")

cur.execute("select user_id from public.friend_cards")
check("before acceptance, only own card is visible", [str(r[0]) for r in cur.fetchall()] == [A])

reset_role()
cur.execute("update public.friendships set status = 'accepted' where requester_id = %s and addressee_id = %s", (A, B))
cur.execute("update public.user_privacy_settings set share_target_band = true where user_id = %s", (B,))
cur.execute("update public.user_programmes set current_day = 42 where user_id = %s", (B,))
cur.execute("update public.user_profiles set target_band = 7.5 where id = %s", (B,))

as_user(A, "alice@example.com")
cur.execute("select user_id, target_band, programme_day from public.friend_cards")
cards = {str(r[0]): r for r in cur.fetchall()}
check("friend sees own card and the friend's card only", set(cards) == {A, B}, str(cards))
check("friend sees shared target band", cards.get(B) is not None and float(cards[B][1]) == 7.5, str(cards))
check("friend does not see unshared programme day", cards.get(B) is not None and cards[B][2] is None, str(cards))

cur.execute("select count(*) from public.activity_completions where user_id = %s", (B,))
check("friend cannot read friend's completions", cur.fetchone()[0] == 0)

as_user(C, "mallory@example.com")
cur.execute("select count(*) from public.friend_cards")
check("non-approved, non-friend sees no cards", cur.fetchone()[0] == 0)
reset_role()

# Blocked pair: B must no longer see A's card (B still sees only their own card).
reset_role()
cur.execute("update public.friendships set status = 'blocked' where requester_id = %s and addressee_id = %s", (A, B))
as_user(B, "bob@example.com")
cur.execute("select user_id from public.friend_cards")
check("blocked pair loses card access", [str(r[0]) for r in cur.fetchall()] == [B])
reset_role()

# B blocked A (block stored as B -> A). A must not be able to send a new request to B.
reset_role()
cur.execute("update public.friendships set requester_id = %s, addressee_id = %s where requester_id = %s and addressee_id = %s", (B, A, A, B))
as_user(B, "bob@example.com")
cur.execute("update public.friendships set status = 'blocked' where requester_id = %s and addressee_id = %s", (B, A))
reset_role()
as_user(A, "alice@example.com")
try:
    cur.execute("insert into public.friendships (requester_id, addressee_id) values (%s, %s)", (A, B))
    check("blocked learner cannot send a new friend request", False, "insert succeeded")
except psycopg.Error:
    check("blocked learner cannot send a new friend request", True)
    conn.rollback(); cur = conn.cursor()
reset_role()

# ---- Writing submissions private to owner --------------------------------
as_user(A, "alice@example.com")
cur.execute("insert into public.writing_submissions (user_id, task_type, prompt, body) values (%s, 'task2', 'Test prompt', 'Draft')", (A,))
check("learner can save own writing draft", cur.rowcount == 1)
as_user(B, "bob@example.com")
cur.execute("select count(*) from public.writing_submissions")
check("another learner cannot read private writing", cur.fetchone()[0] == 0)
reset_role()

# ---- Writing workspace (migration 0003) -----------------------------------
as_user(A, "alice@example.com")
cur.execute("insert into public.writing_submissions (user_id, day_number, task_type, prompt, body, status) values (%s, 5, 'task2', 'P', 'one', 'draft')", (A,))
try:
    cur.execute("insert into public.writing_submissions (user_id, day_number, task_type, prompt, body, status) values (%s, 5, 'task2', 'P', 'two', 'draft')", (A,))
    check("only one draft per learner, day and task", False, "second draft inserted")
except psycopg.Error:
    check("only one draft per learner, day and task", True)
    conn.rollback(); cur = conn.cursor()
    as_user(A, "alice@example.com")

cur.execute("insert into public.writing_submissions (user_id, day_number, task_type, prompt, body, status, submitted_at) values (%s, 6, 'task1', 'P', 'sent', 'submitted', now())", (A,))
cur.execute("update public.writing_submissions set status = 'draft' where day_number = 6 and user_id = %s", (A,))
check("submitted attempt cannot be reopened as a draft", cur.rowcount == 0, f"rowcount={cur.rowcount}")
cur.execute("delete from public.writing_submissions where day_number = 6 and user_id = %s", (A,))
check("submitted attempt cannot be deleted by owner", cur.rowcount == 0, f"rowcount={cur.rowcount}")
cur.execute("update public.writing_submissions set body = 'changed' where day_number = 5 and user_id = %s and status = 'draft'", (A,))
check("owner can still edit their draft", cur.rowcount == 1)
reset_role()

# ---- Reading and vocabulary (migration 0004) -------------------------------
as_user(A, "alice@example.com")
cur.execute("insert into public.user_vocabulary (user_id, word_id, status) values (%s, 'v-mitigate', 'learned')", (A,))
check("learner can set own word status", cur.rowcount == 1)
cur.execute("update public.activity_completions set details = '{\"correct\": 4}'::jsonb where user_id = %s and day_number = 1", (A,))
check("learner can store objective details on own completion", cur.rowcount == 1)
as_user(B, "bob@example.com")
cur.execute("select count(*) from public.user_vocabulary")
check("another learner cannot read private vocabulary status", cur.fetchone()[0] == 0)
cur.execute("update public.user_vocabulary set status = 'difficult' where user_id = %s", (A,))
check("another learner cannot change vocabulary status", cur.rowcount == 0)
reset_role()

# ---- Friends workflow (migration 0005) -------------------------------------
reset_role()
E = str(uuid.uuid4())
cur.execute("insert into auth.users (id, email, raw_user_meta_data) values (%s, 'erin@example.com', '{}')", (E,))
cur.execute("insert into public.allowed_emails (email) values ('erin@example.com')")
cur.execute("update public.user_profiles set username = 'alice_l', invitation_code = 'code-alice-1' where id = %s", (A,))
cur.execute("update public.user_profiles set username = 'erin_e' where id = %s", (E,))
# E sends A a request (E is requester, A is addressee)
as_user(E, "erin@example.com")
cur.execute("select user_id, username from public.find_member('alice_l')")
found = cur.fetchall()
check("member can find another member by username", len(found) == 1 and str(found[0][0]) == A, str(found))
cur.execute("select count(*) from public.find_member('no_such_user')")
check("unknown username returns nothing", cur.fetchone()[0] == 0)
cur.execute("select user_id from public.find_member('code-alice-1')")
check("member can find another member by invitation code", cur.fetchone() is not None)
cur.execute("insert into public.friendships (requester_id, addressee_id) values (%s, %s)", (E, A))
check("requester can send a request", cur.rowcount == 1)
try:
    cur.execute("insert into public.friendships (requester_id, addressee_id) values (%s, %s)", (A, E))
    check("reverse request is refused while one is pending", False, "insert succeeded")
except psycopg.Error:
    check("reverse request is refused while one is pending", True)
    conn.rollback(); cur = conn.cursor()
    as_user(E, "erin@example.com")
reset_role()

# Requester cannot accept their own request
as_user(E, "erin@example.com")
try:
    cur.execute("update public.friendships set status = 'accepted' where requester_id = %s and addressee_id = %s", (E, A))
    check("requester cannot accept their own request", False, "update succeeded")
except psycopg.Error:
    check("requester cannot accept their own request", True)
    conn.rollback(); cur = conn.cursor()
reset_role()

# Addressee A accepts
as_user(A, "alice@example.com")
cur.execute("update public.friendships set status = 'accepted' where requester_id = %s and addressee_id = %s", (E, A))
check("addressee can accept", cur.rowcount == 1)
cur.execute("select other_username, status from public.my_friendships()")
rows = cur.fetchall()
check("my_friendships shows the friend's public name", rows == [("erin_e", "accepted")], str(rows))
reset_role()

# Admin path (no user context) still works
cur.execute("update public.friendships set status = 'accepted' where requester_id = %s and addressee_id = %s", (E, A))
check("administrative update without user context is not restricted", cur.rowcount == 1)

# A blocks E: recorded as blocked by A, E loses access and cannot re-request
as_user(A, "alice@example.com")
cur.execute("update public.friendships set status = 'blocked' where requester_id = %s and addressee_id = %s", (E, A))
check("either party can block", cur.rowcount == 1)
cur.execute("select blocked_by from public.friendships where requester_id = %s and addressee_id = %s", (E, A))
check("block records who blocked", str(cur.fetchone()[0]) == A)
reset_role()
as_user(E, "erin@example.com")
cur.execute("select count(*) from public.my_friendships()")
check("blocked person does not see the block in their list", cur.fetchone()[0] == 0)
cur.execute("select count(*) from public.friend_cards where user_id = %s", (A,))
check("blocked person loses access to the blocker's card", cur.fetchone()[0] == 0)
try:
    cur.execute("insert into public.friendships (requester_id, addressee_id) values (%s, %s)", (E, A))
    check("blocked person cannot send a new request", False, "insert succeeded")
except psycopg.Error:
    check("blocked person cannot send a new request", True)
    conn.rollback(); cur = conn.cursor()
reset_role()

# Blocked row cannot be changed back to accepted by a party (must be deleted to unblock)
as_user(E, "erin@example.com")
try:
    cur.execute("update public.friendships set status = 'accepted' where requester_id = %s and addressee_id = %s", (E, A))
    check("blocked status cannot be overwritten by the other party", False, "update succeeded")
except psycopg.Error:
    check("blocked status cannot be overwritten by the other party", True)
    conn.rollback(); cur = conn.cursor()
reset_role()

# ---- Leaderboard (migration 0006) ------------------------------------------
# State at this point: E and A are friends (accepted above, then blocked by A) -> not friends now.
# Build a fresh accepted friendship A <-> F for the leaderboard test.
reset_role()
F = str(uuid.uuid4())
cur.execute("insert into auth.users (id, email, raw_user_meta_data) values (%s, 'fran@example.com', '{}')", (F,))
cur.execute("insert into public.allowed_emails (email) values ('fran@example.com')")
cur.execute("update public.user_profiles set username = 'fran_f' where id = %s", (F,))
cur.execute("insert into public.friendships (requester_id, addressee_id, status) values (%s, %s, 'accepted')", (A, F))
cur.execute("insert into public.activity_completions (user_id, day_number, activity, status, completed_at) values (%s, 3, 'reading', 'completed', now())", (F,))
cur.execute("insert into public.activity_completions (user_id, day_number, activity, status, completed_at) values (%s, 3, 'writing', 'completed', now())", (F,))

as_user(A, "alice@example.com")
cur.execute("select count(*) from public.friend_leaderboard()")
check("leaderboard is empty when nobody has opted in", cur.fetchone()[0] == 0)
reset_role()
cur.execute("update public.user_privacy_settings set leaderboard_opt_in = true where user_id = %s", (F,))
as_user(A, "alice@example.com")
cur.execute("select user_id, sessions_completed from public.friend_leaderboard()")
rows = {str(r[0]): r[1] for r in cur.fetchall()}
check("opted-in friend appears with aggregate counts", rows == {F: 2}, str(rows))
check("non-opted-in self does not appear", A not in rows)
reset_role()
cur.execute("update public.user_privacy_settings set leaderboard_opt_in = true where user_id = %s", (A,))
as_user(A, "alice@example.com")
cur.execute("select user_id from public.friend_leaderboard()")
ids = {str(r[0]) for r in cur.fetchall()}
check("own row appears once opted in", ids == {A, F}, str(ids))
cur.execute("select count(*) from public.friend_leaderboard() where user_id = %s and is_me", (F,))
check("friend's row is not marked as me", cur.fetchone()[0] == 0)
reset_role()
reset_role()
cur.execute("update public.user_privacy_settings set leaderboard_opt_in = true where user_id = %s", (E,))
as_user(E, "erin@example.com")
cur.execute("select user_id from public.friend_leaderboard()")
ids_e = {str(r[0]) for r in cur.fetchall()}
check("non-friends (even opted in) are not shown to each other", ids_e == {E}, str(ids_e))
reset_role()

# ---- Messaging (migration 0007) --------------------------------------------
# A and F are accepted friends (set in the leaderboard section); E is not a friend of either.
as_user(A, "alice@example.com")
cur.execute("select public.start_conversation(%s)", (F,))
conv_id = cur.fetchone()[0]
check("friends can open a conversation", conv_id is not None)
cur.execute("select public.start_conversation(%s)", (F,))
check("opening again returns the same conversation", cur.fetchone()[0] == conv_id)
cur.execute("insert into public.messages (conversation_id, sender_id, body) values (%s, %s, 'hello fran')", (conv_id, A))
check("participant can send a message", cur.rowcount == 1)
reset_role()

as_user(F, "fran@example.com")
cur.execute("select unread_count, other_id from public.my_conversations()")
rows = cur.fetchall()
check("recipient sees one unread message", rows == [(1, uuid.UUID(A))], str(rows))
cur.execute("select body from public.messages where conversation_id = %s", (conv_id,))
check("recipient can read the message", [r[0] for r in cur.fetchall()] == ["hello fran"])
cur.execute("update public.conversation_members set last_read_at = now() where conversation_id = %s and user_id = %s", (conv_id, F))
cur.execute("select unread_count from public.my_conversations()")
check("marking as read clears the unread count", cur.fetchone()[0] == 0)
cur.execute("insert into public.messages (conversation_id, sender_id, body) values (%s, %s, 'reply')", (conv_id, F))
check("recipient can reply", cur.rowcount == 1)
reset_role()

as_user(E, "erin@example.com")
cur.execute("select count(*) from public.messages where conversation_id = %s", (conv_id,))
check("non-participant cannot read messages", cur.fetchone()[0] == 0)
cur.execute("select count(*) from public.conversation_members where conversation_id = %s", (conv_id,))
check("non-participant cannot see conversation members", cur.fetchone()[0] == 0)
try:
    cur.execute("insert into public.messages (conversation_id, sender_id, body) values (%s, %s, 'intrude')", (conv_id, E))
    check("non-participant cannot send messages", False, "insert succeeded")
except psycopg.Error:
    check("non-participant cannot send messages", True)
    conn.rollback(); cur = conn.cursor()
try:
    cur.execute("select public.start_conversation(%s)", (F,))
    check("cannot open a conversation without friendship", False, "function succeeded")
except psycopg.Error:
    check("cannot open a conversation without friendship", True)
    conn.rollback(); cur = conn.cursor()
reset_role()

# Blocking ends messaging both ways
as_user(A, "alice@example.com")
cur.execute("update public.friendships set status = 'blocked' where requester_id = %s and addressee_id = %s", (A, F))
check("A can block F", cur.rowcount == 1)
try:
    cur.execute("insert into public.messages (conversation_id, sender_id, body) values (%s, %s, 'after block')", (conv_id, A))
    check("blocked pair cannot exchange messages", False, "insert succeeded")
except psycopg.Error:
    check("blocked pair cannot exchange messages", True)
    conn.rollback(); cur = conn.cursor()
reset_role()

# ---- Administrator tools (migration 0008) ----------------------------------
# A learner cannot promote themselves
as_user(E, "erin@example.com")
try:
    cur.execute("update public.user_profiles set role = 'admin' where id = %s", (E,))
    check("learner cannot grant themselves the admin role", cur.rowcount == 0, f"rowcount={cur.rowcount}")
except psycopg.Error:
    check("learner cannot grant themselves the admin role", True)
    conn.rollback(); cur = conn.cursor()
reset_role()
cur.execute("select role from public.user_profiles where id = %s", (E,))
check("learner role is still 'learner'", cur.fetchone()[0] == "learner")

as_user(E, "erin@example.com")
try:
    cur.execute("select public.admin_overview()")
    check("non-admin cannot read admin totals", False, "call succeeded")
except psycopg.Error:
    check("non-admin cannot read admin totals", True)
    conn.rollback(); cur = conn.cursor()
reset_role()

# Make A the administrator (as the SQL editor would)
cur.execute("update public.user_profiles set role = 'admin' where id = %s", (A,))
as_user(A, "alice@example.com")
cur.execute("select public.admin_overview()")
overview = cur.fetchone()[0]
check("administrator gets aggregate totals", isinstance(overview, dict) and "approved_members" in overview and "messages_7d" in overview, str(overview))
check("totals contain no person-level fields", all(not isinstance(v, (list, dict)) for v in overview.values()))
cur.execute("select public.admin_set_member(%s, true)", ("new.person@example.com",))
cur.execute("select email, approved from public.admin_list_members() where email = 'new.person@example.com'")
row = cur.fetchone()
check("administrator can approve a new member", row == ("new.person@example.com", True), str(row))
cur.execute("select public.admin_set_member(%s, false)", ("new.person@example.com",))
cur.execute("select approved from public.admin_list_members() where email = 'new.person@example.com'")
check("administrator can revoke a member", cur.fetchone()[0] is False)
try:
    cur.execute("select public.admin_set_member(%s, true)", ("not-an-email",))
    check("invalid email is refused", False, "call succeeded")
except psycopg.Error:
    check("invalid email is refused", True)
    conn.rollback(); cur = conn.cursor()
    as_user(A, "alice@example.com")
reset_role()
cur.execute("select count(*) from public.user_profiles where role = 'admin'")
check("exactly one administrator in the test data", cur.fetchone()[0] == 1)

# ---- Speaking rooms and achievements (migration 0009) ----------------------
reset_role()
G = str(uuid.uuid4())
cur.execute("insert into auth.users (id, email, raw_user_meta_data) values (%s, 'gina@example.com', '{}')", (G,))
cur.execute("insert into public.allowed_emails (email) values ('gina@example.com')")
cur.execute("update public.user_profiles set username = 'gina_g' where id = %s", (G,))
cur.execute("insert into public.friendships (requester_id, addressee_id, status) values (%s, %s, 'accepted')", (A, G))

as_user(A, "alice@example.com")
cur.execute("insert into public.speaking_rooms (created_by) values (%s) returning id", (A,))
room = cur.fetchone()[0]
cur.execute("insert into public.speaking_room_participants (room_id, user_id, joined_at) values (%s, %s, now())", (room, A))
cur.execute("insert into public.speaking_room_participants (room_id, user_id) values (%s, %s)", (room, G))
check("creator can invite an accepted friend", cur.rowcount == 1)
try:
    cur.execute("insert into public.speaking_room_participants (room_id, user_id) values (%s, %s)", (room, E))
    check("creator cannot invite a non-friend", False, "insert succeeded")
except psycopg.Error:
    check("creator cannot invite a non-friend", True)
    conn.rollback(); cur = conn.cursor()
    as_user(A, "alice@example.com")
cur.execute("insert into public.room_signals (room_id, from_user, to_user, kind, payload) values (%s, %s, %s, 'offer', '{\"sdp\":\"x\"}')", (room, A, G))
check("participant can send call signalling to another participant", cur.rowcount == 1)
cur.execute("insert into public.room_signals (room_id, from_user, to_user, kind, payload) values (%s, %s, %s, 'bye', '{}')", (room, A, G))
check("participant can send a hang-up signal", cur.rowcount == 1)
try:
    cur.execute("insert into public.room_signals (room_id, from_user, to_user, kind, payload) values (%s, %s, %s, 'other', '{}')", (room, A, G))
    check("unknown signal kinds are refused", False, "insert succeeded")
except psycopg.Error:
    check("unknown signal kinds are refused", True)
    conn.rollback(); cur = conn.cursor()
reset_role()

as_user(G, "gina@example.com")
cur.execute("select kind from public.room_signals where room_id = %s", (room,))
check("recipient reads the signals", sorted(r[0] for r in cur.fetchall()) == ["bye", "offer"])
cur.execute("select count(*) from public.speaking_rooms where id = %s", (room,))
check("invited friend can see the room", cur.fetchone()[0] == 1)
cur.execute("delete from public.room_signals where room_id = %s", (room,))
check("recipient can delete consumed signals", cur.rowcount == 2)
reset_role()

as_user(E, "erin@example.com")
cur.execute("select count(*) from public.speaking_rooms where id = %s", (room,))
check("non-participant cannot see the room", cur.fetchone()[0] == 0)
try:
    cur.execute("insert into public.room_signals (room_id, from_user, to_user, kind, payload) values (%s, %s, %s, 'ice', '{}')", (room, E, G))
    check("non-participant cannot send signals into a room", False, "insert succeeded")
except psycopg.Error:
    check("non-participant cannot send signals into a room", True)
    conn.rollback(); cur = conn.cursor()
reset_role()

# Telegram link (0015)
as_user(A, "alice@example.com")
cur.execute("insert into public.telegram_link_codes (code, user_id) values ('ABCD2345', %s)", (A,))
check("learner can create a Telegram link code for self", cur.rowcount == 1)
try:
    cur.execute("insert into public.telegram_link_codes (code, user_id) values ('ZZZZ9999', %s)", (B,))
    check("cannot create a link code for another learner", False, "insert succeeded")
except psycopg.Error:
    check("cannot create a link code for another learner", True)
    conn.rollback(); cur = conn.cursor()
    as_user(A, "alice@example.com")
try:
    cur.execute("insert into public.telegram_links (user_id, chat_id) values (%s, 1)", (A,))
    check("learner cannot link a chat directly (server only)", False, "insert succeeded")
except psycopg.Error:
    check("learner cannot link a chat directly (server only)", True)
    conn.rollback(); cur = conn.cursor()
    as_user(A, "alice@example.com")
reset_role()
cur.execute("insert into public.telegram_links (user_id, chat_id) values (%s, 111)", (B,))
cur.execute("insert into public.telegram_state (chat_id, state) values (111, '{}')")
as_user(A, "alice@example.com")
cur.execute("select count(*) from public.telegram_links")
check("learner cannot see another learner's Telegram link", cur.fetchone()[0] == 0)
cur.execute("select count(*) from public.telegram_link_codes")
check("learner sees only own link codes", cur.fetchone()[0] == 1)
try:
    cur.execute("select count(*) from public.telegram_state")
    check("telegram_state is not readable by learners", cur.fetchone()[0] == 0)
except psycopg.Error:
    check("telegram_state is not readable by learners", True)
    conn.rollback(); cur = conn.cursor()
reset_role()
as_anon()
cur.execute("select count(*) from public.telegram_link_codes")
check("anonymous cannot read link codes", cur.fetchone()[0] == 0)
reset_role()

# Mistake notebook (0016)
as_user(A, "alice@example.com")
cur.execute("insert into public.mistakes (user_id, kind, item_id, prompt, correct) values (%s, 'reading', 'p1:q1', 'Q?', 'A')", (A,))
check("learner can save own mistake", cur.rowcount == 1)
try:
    cur.execute("insert into public.mistakes (user_id, kind, item_id, prompt, correct) values (%s, 'reading', 'p1:q2', 'Q?', 'A')", (B,))
    check("cannot save a mistake for another learner", False, "insert succeeded")
except psycopg.Error:
    check("cannot save a mistake for another learner", True)
    conn.rollback(); cur = conn.cursor()
    as_user(A, "alice@example.com")
try:
    cur.execute("insert into public.mistakes (user_id, kind, item_id, prompt, correct) values (%s, 'speaking', 'x', 'Q?', 'A')", (A,))
    check("mistake kind is restricted", False, "insert succeeded")
except psycopg.Error:
    check("mistake kind is restricted", True)
    conn.rollback(); cur = conn.cursor()
    as_user(A, "alice@example.com")
cur.execute("update public.mistakes set reps = 3, interval_days = 8 where item_id = 'p1:q1'")
check("learner can update own mistake schedule", cur.rowcount == 1)
reset_role()
as_user(B, "bob@example.com")
cur.execute("select count(*) from public.mistakes")
check("learner cannot see another learner's mistakes", cur.fetchone()[0] == 0)
cur.execute("update public.mistakes set mastered = true")
check("learner cannot update another learner's mistakes", cur.rowcount == 0)
reset_role()

# Writing corrections in the notebook and mock attempts (0017)
as_user(A, "alice@example.com")
cur.execute("insert into public.mistakes (user_id, kind, item_id, prompt, correct) values (%s, 'writing', 'w:abc', 'Rewrite', 'Fixed')", (A,))
check("writing corrections can be saved as mistakes", cur.rowcount == 1)
cur.execute(
    "insert into public.mock_attempts (user_id, attempt_index, reading_correct, reading_total, listening_correct, listening_total, reading_band, listening_band, band_low, band_high) "
    "values (%s, 0, 10, 15, 12, 15, 6.5, 7.0, 6.5, 7.5)", (A,))
check("learner can save own mock attempt", cur.rowcount == 1)
try:
    cur.execute(
        "insert into public.mock_attempts (user_id, attempt_index, reading_correct, reading_total, listening_correct, listening_total, reading_band, listening_band, band_low, band_high) "
        "values (%s, 0, 1, 15, 1, 15, 4.0, 4.0, 4.0, 4.5)", (B,))
    check("cannot save a mock attempt for another learner", False, "insert succeeded")
except psycopg.Error:
    check("cannot save a mock attempt for another learner", True)
    conn.rollback(); cur = conn.cursor()
    as_user(A, "alice@example.com")
try:
    cur.execute(
        "insert into public.mock_attempts (user_id, attempt_index, reading_correct, reading_total, listening_correct, listening_total, reading_band, listening_band, band_low, band_high) "
        "values (%s, 1, 1, 15, 1, 15, 4.0, 4.0, 5.0, 4.0)", (A,))
    check("mock band range must be ordered", False, "insert succeeded")
except psycopg.Error:
    check("mock band range must be ordered", True)
    conn.rollback(); cur = conn.cursor()
    as_user(A, "alice@example.com")
reset_role()
as_user(B, "bob@example.com")
cur.execute("select count(*) from public.mock_attempts")
check("learner cannot see another learner's mock attempts", cur.fetchone()[0] == 0)
reset_role()

# Bob chat counter rows (0018)
as_user(A, "alice@example.com")
cur.execute("insert into public.ai_feedback (user_id, kind, day_number, ref_id, model, output) values (%s, 'chat', 1, 'bob', 'm', '{}')", (A,))
check("learner can record a Bob chat counter row", cur.rowcount == 1)
try:
    cur.execute("insert into public.ai_feedback (user_id, kind, day_number, ref_id, model, output) values (%s, 'chat', 1, 'bob', 'm', '{}')", (B,))
    check("cannot record a Bob counter row for another learner", False, "insert succeeded")
except psycopg.Error:
    check("cannot record a Bob counter row for another learner", True)
    conn.rollback(); cur = conn.cursor()
    as_user(A, "alice@example.com")
try:
    cur.execute("insert into public.ai_feedback (user_id, kind, day_number, ref_id, model, output) values (%s, 'gossip', 1, 'bob', 'm', '{}')", (A,))
    check("unknown AI kinds are still refused", False, "insert succeeded")
except psycopg.Error:
    check("unknown AI kinds are still refused", True)
    conn.rollback(); cur = conn.cursor()
    as_user(A, "alice@example.com")
cur.execute("delete from public.ai_feedback where kind = 'chat' and user_id = %s", (A,))  # keep later AI tests unchanged
reset_role()

# Bot features (0019)
reset_role()
cur.execute("insert into public.telegram_links (user_id, chat_id) values (%s, 222) on conflict (user_id) do nothing", (A,))
as_user(A, "alice@example.com")
try:
    cur.execute("update public.telegram_links set lang = 'xx' where user_id = %s", (A,))
    check("bot language is restricted to en/uz/ru", False, "update succeeded")
except psycopg.Error:
    check("bot language is restricted to en/uz/ru", True)
    conn.rollback(); cur = conn.cursor()
    as_user(A, "alice@example.com")
cur.execute("update public.telegram_links set lang = 'uz' where user_id = %s", (A,))
check("learner can change own bot language", cur.rowcount == 1)
reset_role()
cur.execute("insert into public.telegram_timers (user_id, chat_id, minutes, ends_at) values (%s, 222, 25, now() + interval '25 minutes')", (A,))
as_user(A, "alice@example.com")
try:
    cur.execute("select count(*) from public.telegram_timers")
    check("timers are not readable by learners", cur.fetchone()[0] == 0)
except psycopg.Error:
    check("timers are not readable by learners", True)
    conn.rollback(); cur = conn.cursor()
reset_role()
try:
    cur.execute("insert into public.telegram_timers (user_id, chat_id, minutes, ends_at) values (%s, 222, 500, now())", (A,))
    check("timer length is limited", False, "insert succeeded")
except psycopg.Error:
    check("timer length is limited", True)
    conn.rollback(); cur = conn.cursor()
cur.execute("delete from public.telegram_timers")
cur.execute("delete from public.telegram_links where user_id = %s", (A,))

# Avatars (0020): presets and small photos are allowed; web addresses are not
as_user(G, "gina@example.com")
cur.execute("update public.user_profiles set avatar_url = 'preset:crown' where id = %s", (G,))
check("learner can choose a preset avatar", cur.rowcount == 1)
cur.execute("update public.user_profiles set avatar_url = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==', avatar_rights_at = now() where id = %s", (G,))
check("learner can save a small photo avatar with the rights date", cur.rowcount == 1)
for label, bad in [("web address", "https://example.com/x.png"), ("script", "javascript:alert(1)"), ("svg data address", "data:image/svg+xml;base64,PHN2Zz4=")]:
    try:
        cur.execute("update public.user_profiles set avatar_url = %s where id = %s", (bad, G))
        check(f"avatar rejects a {label}", False, "update succeeded")
    except psycopg.Error:
        check(f"avatar rejects a {label}", True)
        conn.rollback(); cur = conn.cursor()
        as_user(G, "gina@example.com")
try:
    cur.execute("update public.user_profiles set avatar_url = %s where id = %s", ("data:image/jpeg;base64," + "A" * 40000, G))
    check("avatar rejects an oversized photo", False, "update succeeded")
except psycopg.Error:
    check("avatar rejects an oversized photo", True)
    conn.rollback(); cur = conn.cursor()
    as_user(G, "gina@example.com")
cur.execute("update public.user_profiles set avatar_url = null, avatar_rights_at = null where id = %s", (G,))
reset_role()

# Daily hours (0021): each learner chooses 1 or 2 hours for themselves, nothing else
as_user(G, "gina@example.com")
cur.execute("update public.user_programmes set daily_hours = 1 where user_id = %s", (G,))
check("learner can choose a 1-hour plan", cur.rowcount == 1)
cur.execute("update public.user_programmes set daily_hours = 2 where user_id = %s", (G,))
check("learner can choose a 2-hour plan", cur.rowcount == 1)
try:
    cur.execute("update public.user_programmes set daily_hours = 3 where user_id = %s", (G,))
    check("daily hours rejects 3", False, "update succeeded")
except psycopg.Error:
    check("daily hours rejects 3", True)
    conn.rollback(); cur = conn.cursor()
    as_user(G, "gina@example.com")
cur.execute("update public.user_programmes set daily_hours = 1 where user_id = %s", (A,))
check("learner cannot change another learner's daily hours", cur.rowcount == 0)
reset_role()

# Shared achievements: only visible to accepted friends when sharing is on
as_user(A, "alice@example.com")
cur.execute("insert into public.user_achievements (user_id, achievement_id) values (%s, 'first-day')", (A,))
reset_role()
cur.execute("update public.user_privacy_settings set share_achievements = true where user_id = %s", (A,))
as_user(G, "gina@example.com")
cur.execute("select achievement_id from public.friend_achievements()")
check("friend sees achievements the owner chose to share", [r[0] for r in cur.fetchall()] == ["first-day"])
reset_role()
cur.execute("update public.user_privacy_settings set share_achievements = false where user_id = %s", (A,))
as_user(G, "gina@example.com")
cur.execute("select count(*) from public.friend_achievements()")
check("achievements stay private when sharing is off", cur.fetchone()[0] == 0)
reset_role()

# ---- Diagnostic attempts (migration 0011) ----------------------------------
DIAG = ("insert into public.diagnostic_attempts (user_id, form_id, programme_day, reading_correct, reading_total, "
        "listening_correct, listening_total, writing_words, writing_checks_met, writing_checks_total, band_low, band_high) "
        "values (%s, 'diag-a', 1, %s, 8, %s, %s, 120, 5, 9, %s, %s)")

def diag_insert_fails(name, uid, email, params):
    as_user(uid, email)
    global cur
    try:
        cur.execute(DIAG, params)
        check(name, False, "insert succeeded")
    except psycopg.Error:
        check(name, True)
        conn.rollback(); cur = conn.cursor()
    reset_role()

as_user(A, "alice@example.com")
cur.execute(DIAG, (A, 6, 5, 6, 6.0, 7.0))
check("learner can save own diagnostic attempt", cur.rowcount == 1)
cur.execute(DIAG, (A, 4, None, None, 5.0, 6.5))
check("diagnostic can be saved without listening (no audio)", cur.rowcount == 1)
cur.execute("select count(*) from public.diagnostic_attempts")
check("learner reads own diagnostic attempts", cur.fetchone()[0] == 2)
cur.execute("update public.diagnostic_attempts set band_high = 9.0 where user_id = %s", (A,))
check("learner cannot change a saved diagnostic result", cur.rowcount == 0, f"rowcount={cur.rowcount}")
cur.execute("delete from public.diagnostic_attempts where user_id = %s", (A,))
check("learner cannot delete a saved diagnostic result", cur.rowcount == 0, f"rowcount={cur.rowcount}")
reset_role()

as_user(B, "bob@example.com")
cur.execute("select count(*) from public.diagnostic_attempts")
check("friend cannot read another learner's diagnostic", cur.fetchone()[0] == 0)
reset_role()
diag_insert_fails("cannot save a diagnostic for another learner", B, "bob@example.com", (A, 8, 6, 6, 8.5, 9.0))
diag_insert_fails("non-member cannot save a diagnostic", C, "mallory@example.com", (C, 8, 6, 6, 8.5, 9.0))
diag_insert_fails("revoked member cannot save a diagnostic", D, "dave@example.com", (D, 8, 6, 6, 8.5, 9.0))
diag_insert_fails("band range must be low <= high", A, "alice@example.com", (A, 6, 5, 6, 7.0, 6.0))
diag_insert_fails("correct answers cannot exceed total", A, "alice@example.com", (A, 9, 5, 6, 6.0, 7.0))
diag_insert_fails("listening score needs both correct and total", A, "alice@example.com", (A, 6, 5, None, 6.0, 7.0))
diag_insert_fails("band outside 0-9 is rejected", A, "alice@example.com", (A, 6, 5, 6, 6.0, 9.5))

as_anon()
cur.execute("select count(*) from public.diagnostic_attempts")
check("anonymous role sees no diagnostic attempts", cur.fetchone()[0] == 0)
reset_role()

# The estimate must not leak through the friend-facing view.
cur.execute("select column_name from information_schema.columns where table_schema = 'public' and table_name = 'friend_cards'")
cols = {r[0] for r in cur.fetchall()}
check("friend_cards exposes no diagnostic band columns", not any("band_low" in c or "band_high" in c or "diagnostic" in c for c in cols), str(sorted(cols)))

# ---- Privacy toggles (migration 0012) --------------------------------------
# A <-> G and A <-> F are accepted friends; E is a member but nobody's friend now.
check("friend_cards exposes exactly the share-approved columns",
      cols == {"user_id", "display_name", "avatar_url", "username", "target_band", "programme_day", "study_streak"},
      str(sorted(cols)))

reset_role()
cur.execute("update public.user_profiles set display_name = 'Gina G', invitation_code = 'code-gina-1' where id = %s", (G,))
for days_ago, day in ((0, 10), (1, 9), (2, 8), (5, 7)):  # 3 consecutive days ending today, then a gap
    cur.execute("insert into public.activity_completions (user_id, day_number, activity, status, completed_at) "
                "values (%s, %s, 'reading', 'completed', now() - make_interval(days => %s))", (G, day, days_ago))

def card_of(viewer, email, uid):
    as_user(viewer, email)
    cur.execute("select display_name, username, study_streak from public.friend_cards where user_id = %s", (uid,))
    row = cur.fetchone()
    reset_role()
    return row

def friendship_name(viewer, email, uid):
    as_user(viewer, email)
    cur.execute("select other_display_name, other_username from public.my_friendships() where other_id = %s", (uid,))
    row = cur.fetchone()
    reset_role()
    return row

row = card_of(A, "alice@example.com", G)
check("by default a friend sees display name and username", row is not None and row[0] == "Gina G" and row[1] == "gina_g", str(row))
check("study streak is private by default", row is not None and row[2] is None, str(row))

# Only the owner can change their own privacy settings.
as_user(A, "alice@example.com")
cur.execute("update public.user_privacy_settings set share_display_name = false where user_id = %s", (G,))
check("a friend cannot change someone else's privacy settings", cur.rowcount == 0, f"rowcount={cur.rowcount}")
reset_role()
as_user(E, "erin@example.com")
cur.execute("select count(*) from public.user_privacy_settings where user_id = %s", (G,))
check("other members cannot read someone's privacy settings", cur.fetchone()[0] == 0)
reset_role()

as_user(G, "gina@example.com")
cur.execute("update public.user_privacy_settings set share_streak = true where user_id = %s", (G,))
check("owner can switch on streak sharing", cur.rowcount == 1)
reset_role()
row = card_of(A, "alice@example.com", G)
check("friend sees a shared streak (consecutive days ending today)", row is not None and row[2] == 3, str(row))

as_user(G, "gina@example.com")
cur.execute("update public.user_privacy_settings set share_display_name = false where user_id = %s", (G,))
reset_role()
row = card_of(A, "alice@example.com", G)
check("hidden display name is null in friend_cards", row is not None and row[0] is None and row[1] == "gina_g", str(row))
check("hidden display name falls back to @username in my_friendships",
      friendship_name(A, "alice@example.com", G) == ("@gina_g", "gina_g"), str(friendship_name(A, "alice@example.com", G)))

as_user(G, "gina@example.com")
cur.execute("update public.user_privacy_settings set share_username = false where user_id = %s", (G,))
reset_role()
row = card_of(A, "alice@example.com", G)
check("hidden username is null in friend_cards", row is not None and row[1] is None, str(row))
check("name and username both hidden shows a neutral label",
      friendship_name(A, "alice@example.com", G) == ("A learner", None), str(friendship_name(A, "alice@example.com", G)))

as_user(E, "erin@example.com")
cur.execute("select count(*) from public.find_member('gina_g')")
check("a hidden username cannot be searched", cur.fetchone()[0] == 0)
cur.execute("select user_id, username, display_name from public.find_member('code-gina-1')")
found = cur.fetchall()
check("invitation code still finds the member, without hidden fields",
      len(found) == 1 and str(found[0][0]) == G and found[0][1] is None and found[0][2] == "A learner", str(found))
cur.execute("select count(*) from public.friend_cards where user_id = %s", (G,))
check("non-friend still sees no card", cur.fetchone()[0] == 0)
reset_role()

row = card_of(G, "gina@example.com", G)
check("owner always sees their own name and username", row is not None and row[0] == "Gina G" and row[1] == "gina_g", str(row))

# Names in conversations and the leaderboard follow the same rule (F is A's friend with a conversation).
reset_role()
cur.execute("update public.user_profiles set display_name = 'Fran F' where id = %s", (F,))
as_user(F, "fran@example.com")
cur.execute("update public.user_privacy_settings set share_display_name = false where user_id = %s", (F,))
reset_role()
as_user(A, "alice@example.com")
cur.execute("select other_display_name from public.my_conversations() where other_id = %s", (F,))
check("conversation list respects a hidden display name", [r[0] for r in cur.fetchall()] == ["@fran_f"])
reset_role()
# F was blocked by A in the messaging section, so use G (accepted friend, name and username hidden).
cur.execute("update public.user_privacy_settings set leaderboard_opt_in = true where user_id = %s", (G,))
as_user(A, "alice@example.com")
cur.execute("select display_name, username from public.friend_leaderboard() where user_id = %s", (G,))
check("leaderboard respects hidden name and username", cur.fetchall() == [("A learner", None)])
cur.execute("select display_name from public.friend_leaderboard() where is_me")
check("own leaderboard row keeps the real display name", [r[0] for r in cur.fetchall()] != ["A learner"])
reset_role()

# Streak resets when the latest study day is older than yesterday.
cur.execute("update public.activity_completions set completed_at = completed_at - interval '3 days' where user_id = %s", (G,))
row = card_of(A, "alice@example.com", G)
check("a broken streak shows 0", row is not None and row[2] == 0, str(row))

as_user(G, "gina@example.com")
cur.execute("update public.user_privacy_settings set share_streak = false where user_id = %s", (G,))
reset_role()
row = card_of(A, "alice@example.com", G)
check("switching streak sharing off hides it again", row is not None and row[2] is None, str(row))

# ---- AI feedback (migration 0013) ------------------------------------------
AIF = ("insert into public.ai_feedback (user_id, kind, day_number, ref_id, model, output) "
       "values (%s, %s, 1, 'ref-1', 'gemini-test', '{\"summary\": \"ok\"}'::jsonb)")

def aif_insert_fails(name, uid, email, params):
    as_user(uid, email)
    global cur
    try:
        cur.execute(AIF, params)
        check(name, False, "insert succeeded")
    except psycopg.Error:
        check(name, True)
        conn.rollback(); cur = conn.cursor()
    reset_role()

as_user(A, "alice@example.com")
cur.execute(AIF, (A, "writing"))
check("learner can save own AI feedback", cur.rowcount == 1)
cur.execute(AIF, (A, "vocabulary"))
cur.execute("select count(*) from public.ai_feedback")
check("learner reads own AI feedback", cur.fetchone()[0] == 2)
cur.execute("update public.ai_feedback set output = '{}'::jsonb where user_id = %s", (A,))
check("learner cannot edit saved AI feedback", cur.rowcount == 0, f"rowcount={cur.rowcount}")
reset_role()

as_user(B, "bob@example.com")
cur.execute("select count(*) from public.ai_feedback")
check("friend cannot read another learner's AI feedback", cur.fetchone()[0] == 0)
cur.execute("delete from public.ai_feedback where user_id = %s", (A,))
check("friend cannot delete another learner's AI feedback", cur.rowcount == 0, f"rowcount={cur.rowcount}")
reset_role()

aif_insert_fails("cannot save AI feedback for another learner", B, "bob@example.com", (A, "writing"))
aif_insert_fails("non-member cannot save AI feedback", C, "mallory@example.com", (C, "writing"))
aif_insert_fails("revoked member cannot save AI feedback", D, "dave@example.com", (D, "writing"))
aif_insert_fails("AI feedback kind must be known", A, "alice@example.com", (A, "essay-marking"))

as_anon()
cur.execute("select count(*) from public.ai_feedback")
check("anonymous role sees no AI feedback", cur.fetchone()[0] == 0)
reset_role()

as_user(A, "alice@example.com")
cur.execute("delete from public.ai_feedback where user_id = %s and kind = 'vocabulary'", (A,))
check("learner can delete own AI feedback", cur.rowcount == 1, f"rowcount={cur.rowcount}")
reset_role()

# ---- Summary ---------------------------------------------------------------
conn.close()
print()
print(f"{len(passed)} passed, {len(failed)} failed")
if failed:
    print("FAILED:")
    for f in failed:
        print("  -", f)
    sys.exit(1)
