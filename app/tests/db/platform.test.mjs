import assert from "node:assert/strict";
import { before, describe, it } from "node:test";

import { as, createDb, fails } from "./harness.mjs";

const PLATFORM = "staff@nextminds.test";
let db;
let orgA;
let orgB;

const q = (sql, params) => db.query(sql, params).then((r) => r.rows);
const one = async (sql, params) => (await q(sql, params))[0];

describe("platform migration", () => {
  before(async () => {
    db = await createDb();
    await db.exec(`insert into public.admins (email) values ('${PLATFORM}')`);
    orgA = (await as(db, PLATFORM, () => one(`select public.create_client_org('Client A', 'client-a', 'owner-a@a.test', array['crm','calendar','appointments']) as id`))).id;
    orgB = (await as(db, PLATFORM, () => one(`select public.create_client_org('Client B', 'client-b', 'owner-b@b.test', array['crm']) as id`))).id;
    // Extra members in A.
    await db.exec(`
      insert into public.organization_members (org_id, email, role_id)
      select '${orgA}', 'staff-a@a.test', id from public.roles where key = 'staff' and org_id is null;
      insert into public.organization_members (org_id, email, role_id)
      select '${orgA}', 'viewer-a@a.test', id from public.roles where key = 'read_only' and org_id is null;
    `);
  });

  it("provisions clients with only the requested modules", async () => {
    const mods = await q(`select module_id from public.organization_modules where org_id = '${orgA}' and enabled order by module_id`);
    assert.deepEqual(mods.map((m) => m.module_id), ["appointments", "calendar", "crm"]);
    const stages = await q(`select count(*)::int as n from public.pipeline_stages where org_id = '${orgA}'`);
    assert.equal(stages[0].n, 5);
  });

  it("only platform admins can create clients or switch modules", async () => {
    assert.match(await fails(as(db, "owner-a@a.test", () => q(`select public.create_client_org('X', 'xxx', 'x@x.test')`))), /platform admins/);
    assert.match(await fails(as(db, "owner-a@a.test", () => q(`select public.set_org_module('${orgA}', 'forms', true)`))), /platform admins/);
  });

  it("lets an owner work inside their own organization", async () => {
    await as(db, "owner-a@a.test", () => q(`insert into public.contacts (org_id, full_name, email) values ('${orgA}', 'Ada', 'ada@x.test')`));
    const rows = await as(db, "owner-a@a.test", () => q(`select full_name from public.contacts`));
    assert.deepEqual(rows.map((r) => r.full_name), ["Ada"]);
  });

  it("keeps one client's data invisible and untouchable for another", async () => {
    await as(db, "owner-b@b.test", () => q(`insert into public.contacts (org_id, full_name) values ('${orgB}', 'Bea')`));
    const aSees = await as(db, "owner-a@a.test", () => q(`select full_name from public.contacts order by 1`));
    const bSees = await as(db, "owner-b@b.test", () => q(`select full_name from public.contacts order by 1`));
    assert.deepEqual(aSees.map((r) => r.full_name), ["Ada"]);
    assert.deepEqual(bSees.map((r) => r.full_name), ["Bea"]);
    assert.match(await fails(as(db, "owner-a@a.test", () => q(`insert into public.contacts (org_id, full_name) values ('${orgB}', 'Intruder')`))), /row-level security/);
    // Updates and deletes reach zero rows, not an error and not B's data.
    const upd = await as(db, "owner-a@a.test", () => db.query(`update public.contacts set full_name = 'Hacked' where org_id = '${orgB}'`));
    assert.equal(upd.affectedRows, 0);
    const del = await as(db, "owner-a@a.test", () => db.query(`delete from public.contacts where org_id = '${orgB}'`));
    assert.equal(del.affectedRows, 0);
  });

  it("blocks cross-organization references", async () => {
    const bContact = (await one(`select id from public.contacts where org_id = '${orgB}'`)).id;
    const stage = (await one(`select id from public.pipeline_stages where org_id = '${orgA}' limit 1`)).id;
    const err = await fails(as(db, "owner-a@a.test", () => q(`insert into public.deals (org_id, title, stage_id, contact_id) values ('${orgA}', 'Bad deal', '${stage}', '${bContact}')`)));
    assert.match(err, /foreign key/);
  });

  it("treats a disabled module as if it did not exist", async () => {
    assert.match(await fails(as(db, "owner-a@a.test", () => q(`insert into public.products (org_id, name, slug) values ('${orgA}', 'Mug', 'mug')`))), /row-level security/);
    assert.equal((await as(db, "owner-a@a.test", () => q(`select * from public.products`))).length, 0);
    // A platform admin is held to the same rule.
    assert.match(await fails(as(db, PLATFORM, () => q(`insert into public.products (org_id, name, slug) values ('${orgA}', 'Mug', 'mug')`))), /row-level security/);
  });

  it("enforces roles", async () => {
    await as(db, "staff-a@a.test", () => q(`insert into public.contacts (org_id, full_name) values ('${orgA}', 'Made by staff')`));
    const del = await as(db, "staff-a@a.test", () => db.query(`delete from public.contacts where full_name = 'Made by staff'`));
    assert.equal(del.affectedRows, 0, "staff cannot delete");
    assert.match(await fails(as(db, "viewer-a@a.test", () => q(`insert into public.contacts (org_id, full_name) values ('${orgA}', 'Nope')`))), /row-level security/);
    assert.ok((await as(db, "viewer-a@a.test", () => q(`select 1 from public.contacts`))).length > 0, "read only can view");
    const ownerDel = await as(db, "owner-a@a.test", () => db.query(`delete from public.contacts where full_name = 'Made by staff'`));
    assert.equal(ownerDel.affectedRows, 1);
  });

  it("stops outsiders and non-members completely", async () => {
    assert.equal((await as(db, "stranger@x.test", () => q(`select * from public.contacts`))).length, 0);
    assert.equal((await as(db, "stranger@x.test", () => q(`select * from public.organizations`))).length, 0);
    assert.equal((await as(db, null, () => q(`select * from public.contacts`).catch(() => []))).length, 0);
  });

  it("respects module dependencies and keeps data when a module is switched off", async () => {
    assert.match(await fails(as(db, PLATFORM, () => q(`select public.set_org_module('${orgA}', 'crm', false)`))), /depends on/);
    assert.match(await fails(as(db, PLATFORM, () => q(`select public.set_org_module('${orgB}', 'forms', true)`)).then(() => as(db, PLATFORM, () => q(`select public.set_org_module('${orgB}', 'tasks', true)`)))), /NextMinds workspace/);
    assert.match(await fails(as(db, PLATFORM, () => q(`select public.set_org_module('${orgB}', 'appointments', true)`))), /needs the calendar module/);
    await as(db, PLATFORM, () => q(`select public.set_org_module('${orgA}', 'appointments', false)`));
    await as(db, PLATFORM, () => q(`select public.set_org_module('${orgA}', 'calendar', false)`));
    assert.equal((await as(db, "owner-a@a.test", () => q(`select * from public.calendar_events`))).length, 0, "calendar hidden");
    await as(db, PLATFORM, () => q(`select public.set_org_module('${orgA}', 'calendar', true)`));
    await as(db, PLATFORM, () => q(`select public.set_org_module('${orgA}', 'appointments', true)`));
  });

  it("does not let members change plan, status or slug, but lets them edit their profile", async () => {
    assert.match(await fails(as(db, "owner-a@a.test", () => q(`update public.organizations set plan = 'enterprise' where id = '${orgA}'`))), /platform admins/);
    const ok = await as(db, "owner-a@a.test", () => db.query(`update public.organizations set phone = '555-0100' where id = '${orgA}'`));
    assert.equal(ok.affectedRows, 1);
    const staffTry = await as(db, "staff-a@a.test", () => db.query(`update public.organizations set phone = '1' where id = '${orgA}'`));
    assert.equal(staffTry.affectedRows, 0, "staff cannot edit settings");
  });

  it("blocks owners from granting the Super Admin role", async () => {
    const err = await fails(as(db, "owner-a@a.test", () => q(`insert into public.organization_members (org_id, email, role_id) select '${orgA}', 'evil@a.test', id from public.roles where key = 'super_admin'`)));
    assert.ok(err);
  });

  it("hides integration secrets from the browser", async () => {
    const integ = await one(`insert into public.integrations (org_id, provider, name) values ('${orgA}', 'resend', 'Email') returning id`);
    await db.exec(`insert into public.integration_secrets (integration_id, secret_ref) values ('${integ.id}', 'vault:resend')`);
    assert.match(await fails(as(db, "owner-a@a.test", () => q(`select * from public.integration_secrets`))), /permission denied/);
  });

  it("suspending an organization closes it", async () => {
    await as(db, PLATFORM, () => q(`update public.organizations set status = 'suspended' where id = '${orgB}'`));
    assert.equal((await as(db, "owner-b@b.test", () => q(`select * from public.contacts`))).length, 0);
    await as(db, PLATFORM, () => q(`update public.organizations set status = 'active' where id = '${orgB}'`));
    assert.equal((await as(db, "owner-b@b.test", () => q(`select * from public.contacts`))).length, 1);
  });

  it("reports the right context after sign-in", async () => {
    const ctx = (await as(db, "owner-a@a.test", () => one(`select public.my_platform_context() as c`))).c;
    assert.equal(ctx.is_platform_admin, false);
    assert.equal(ctx.organizations.length, 1);
    const org = ctx.organizations[0];
    assert.equal(org.role, "owner");
    assert.ok(org.modules.includes("crm") && !org.modules.includes("ecommerce"));
    assert.ok(org.permissions.includes("crm.delete") && !org.permissions.includes("ecommerce.view"));
    const admin = (await as(db, PLATFORM, () => one(`select public.my_platform_context() as c`))).c;
    assert.equal(admin.is_platform_admin, true);
    assert.ok(admin.organizations.length >= 3, "master plus both clients");
    assert.equal(admin.organizations[0].is_master, true);
  });

  describe("public booking", () => {
    let service;
    before(async () => {
      await db.exec(`
        insert into public.services (org_id, name, duration_minutes, price) values ('${orgA}', 'Consultation', 30, 0);
        insert into public.staff_availability (org_id, staff_email, weekday, start_time, end_time)
        select '${orgA}', 'staff-a@a.test', d, '09:00', '17:00' from generate_series(0, 6) d;
      `);
      service = (await one(`select id from public.services where org_id = '${orgA}'`)).id;
    });

    it("offers slots, books them and links contact and calendar", async () => {
      const day = (await one(`select (current_date + 2) as d`)).d.toISOString().slice(0, 10);
      const slots = await as(db, null, () => q(`select * from public.available_slots('client-a', '${service}', '${day}')`));
      assert.ok(slots.length >= 10);
      const first = slots[0].starts_at.toISOString();
      const booked = (await as(db, null, () => one(`select public.book_appointment('client-a', '${service}', 'staff-a@a.test', '${first}', 'Pat Lee', 'Pat@Lee.test', '555', 'hi') as r`))).r;
      assert.ok(booked.token);
      const ap = await one(`select contact_id, event_id, status from public.appointments where org_id = '${orgA}'`);
      assert.ok(ap.contact_id && ap.event_id && ap.status === "pending");
      assert.equal((await one(`select email from public.contacts where id = '${ap.contact_id}'`)).email, "pat@lee.test");
      assert.match(await fails(as(db, null, () => q(`select public.book_appointment('client-a', '${service}', 'staff-a@a.test', '${first}', 'Dup', 'd@d.test')`))), /no longer available/);
      const left = await as(db, null, () => q(`select * from public.available_slots('client-a', '${service}', '${day}')`));
      assert.equal(left.length, slots.length - 1);
      assert.equal((await as(db, null, () => one(`select public.cancel_appointment('${booked.token}') as ok`))).ok, true);
      assert.equal((await one(`select count(*)::int as n from public.calendar_events where org_id = '${orgA}'`)).n, 0);
    });

    it("refuses bookings for organizations without the module and for bad input", async () => {
      assert.match(await fails(as(db, null, () => q(`select public.book_appointment('client-b', '${service}', null, now() + interval '2 days', 'X', 'x@x.test')`))), /not available/);
      assert.match(await fails(as(db, null, () => q(`select public.book_appointment('client-a', '${service}', null, now() - interval '1 day', 'X', 'x@x.test')`))), /future/);
      assert.match(await fails(as(db, null, () => q(`select public.book_appointment('client-a', '${service}', null, now() + interval '2 days', 'X', 'not-an-email')`))), /valid email/);
    });
  });

  describe("forms", () => {
    it("accepts public submissions only for published forms and creates a contact", async () => {
      await as(db, PLATFORM, () => q(`select public.set_org_module('${orgA}', 'forms', true)`));
      const form = await one(`insert into public.forms (org_id, name, status) values ('${orgA}', 'Contact us', 'published') returning id`);
      await db.exec(`insert into public.form_fields (org_id, form_id, label, name, kind, required, position) values
        ('${orgA}', '${form.id}', 'Name', 'name', 'text', true, 1), ('${orgA}', '${form.id}', 'Email', 'email', 'email', true, 2)`);
      assert.equal((await as(db, null, () => one(`select public.submit_form('${form.id}', '{"name":"Zed","email":"Zed@z.test"}') as ok`))).ok, true);
      assert.equal((await one(`select count(*)::int as n from public.contacts where email = 'zed@z.test'`)).n, 1);
      assert.match(await fails(as(db, null, () => q(`select public.submit_form('${form.id}', '{"name":"","email":"z@z.test"}')`))), /required/);
      await db.exec(`update public.forms set status = 'draft' where id = '${form.id}'`);
      assert.match(await fails(as(db, null, () => q(`select public.submit_form('${form.id}', '{"name":"A","email":"a@a.test"}')`))), /not available/);
    });
  });
});

describe("role rules", () => {
  it("match the interface's own copy of the rules", async () => {
    const { MODULES, systemRoleAllows } = await import("../../src/platform/modules.ts");
    const rows = await db.query(`select r.key as role, p.module_id, p.action from public.role_permissions rp join public.roles r on r.id = rp.role_id join public.permissions p on p.key = rp.permission_key where r.is_system`);
    const have = new Set(rows.rows.map((r) => `${r.role}:${r.module_id}.${r.action}`));
    const dbModules = (await db.query(`select id from public.module_registry`)).rows.map((r) => r.id).sort();
    assert.deepEqual(MODULES.map((m) => m.id).sort(), dbModules, "module lists differ between modules.ts and platform.sql");
    for (const role of ["super_admin", "owner", "admin", "manager", "staff", "read_only"])
      for (const m of MODULES) for (const a of ["view", "create", "edit", "delete"]) assert.equal(have.has(`${role}:${m.id}.${a}`), systemRoleAllows(role, m.id, a), `${role} ${m.id}.${a}`);
  });
});
