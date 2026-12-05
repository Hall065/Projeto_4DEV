const assert = require('node:assert/strict');
const fs = require('node:fs');
const { PGlite } = require(process.argv[2] || '@electric-sql/pglite');

async function main() {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create schema connect;
      create table connect.class_weekly_patterns(id uuid primary key);
      create table connect.lesson_schedules(id uuid primary key, connect_class_weekly_pattern_id uuid);
      grant usage on schema connect to authenticated;
      grant select on connect.class_weekly_patterns to authenticated;
      grant insert, select on connect.lesson_schedules to authenticated;
      alter table connect.class_weekly_patterns enable row level security;
      create policy test_read on connect.class_weekly_patterns for select to authenticated
        using(id = '10000000-0000-0000-0000-000000000001');
      alter table connect.lesson_schedules enable row level security;
      create policy test_insert on connect.lesson_schedules for insert to authenticated with check(true);
      create policy test_read on connect.lesson_schedules for select to authenticated using(true);
      insert into connect.class_weekly_patterns values
        ('10000000-0000-0000-0000-000000000001'),
        ('10000000-0000-0000-0000-000000000002');
    `);
    const securitySnapshot = async () => (await db.query(`
      select c.relname, c.relrowsecurity, c.relacl::text
      from pg_class c join pg_namespace n on n.oid=c.relnamespace
      where n.nspname='connect' and c.relkind='r' order by c.relname
    `)).rows;
    const before = await securitySnapshot();
    const migration = fs.readFileSync(process.argv[3] || 'supabase/migrations/20261205161734_campus_rooms_mobile.sql', 'utf8');
    await db.exec(migration);
    await db.exec(migration);
    assert.deepEqual(await securitySnapshot(), before);
    await db.exec(`
      update connect.class_weekly_patterns set campus_room_id = 'A-0-11'
        where id='10000000-0000-0000-0000-000000000001';
      update connect.class_weekly_patterns set campus_room_id = 'D-2-11'
        where id='10000000-0000-0000-0000-000000000002';
      set role authenticated;
      insert into connect.lesson_schedules values
        ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', null),
        ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000001', 'C-0-11'),
        ('20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000002', null);
    `);
    const { rows } = await db.query('select campus_room_id from connect.lesson_schedules order by id');
    assert.deepEqual(rows.map(row => row.campus_room_id), ['A-0-11', 'C-0-11', null]);
    await db.exec('reset role');
    const { rows: funcs } = await db.query("select prosecdef from pg_proc where oid='connect.inherit_campus_room()'::regprocedure");
    assert.equal(funcs[0].prosecdef, false);
    console.log('PASS SQL: aplicação repetida, sala herdada, override e padrão oculto por RLS');
    console.log('PASS SQL: grants e RLS preservados, função SECURITY INVOKER');
  } finally {
    await db.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
