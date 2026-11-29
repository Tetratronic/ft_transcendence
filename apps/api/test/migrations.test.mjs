import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';

async function migration(name) {
  return readFile(new URL(`../prisma/migrations/${name}/migration.sql`, import.meta.url), 'utf8');
}

test('existing like alerts collapse per person and post, preserving read status and separate comments', async () => {
  const db = new PGlite();
  try {
    await db.exec(await migration('20261119232208_init'));
    await db.exec(await migration('20261120160000_notifications'));
    await db.exec(`
      INSERT INTO "User" ("id", "username", "updatedAt") VALUES
        ('author', 'author', now()), ('alice', 'alice', now()), ('bob', 'bob', now());
      INSERT INTO "Notification" ("id", "recipientId", "actorId", "href", "text", "read") VALUES
        ('one', 'author', 'alice', '/dashboard/posts/a', 'liked your post.', false),
        ('two', 'author', 'alice', '/dashboard/posts/a', 'liked your post.', true),
        ('three', 'author', 'bob', '/dashboard/posts/a', 'liked your post.', false),
        ('four', 'author', 'alice', '/dashboard/posts/b', 'liked your post.', false),
        ('five', 'author', 'alice', '/dashboard/posts/a', 'commented on your post.', false),
        ('six', 'author', 'alice', '/dashboard/posts/a', 'commented on your post.', false);
    `);
    await db.exec(await migration('20261120163000_deduplicate_like_notifications'));
    const { rows } = await db.query('SELECT "id", "likedPostId", "read" FROM "Notification" ORDER BY "id"');
    assert.deepEqual(rows, [
      { id: 'five', likedPostId: null, read: false },
      { id: 'four', likedPostId: 'b', read: false },
      { id: 'six', likedPostId: null, read: false },
      { id: 'three', likedPostId: 'a', read: false },
      { id: 'two', likedPostId: 'a', read: true },
    ]);

    const duplicate = await db.query(`
      INSERT INTO "Notification" ("id", "recipientId", "actorId", "href", "text", "likedPostId")
      VALUES ('again', 'author', 'alice', '/dashboard/posts/a', 'liked your post.', 'a')
      ON CONFLICT DO NOTHING RETURNING "id"
    `);
    assert.equal(duplicate.rows.length, 0);
  } finally {
    await db.close();
  }
});

test('two-factor migration adds replay and lockout columns to User', async () => {
  const db = new PGlite();
  try {
    await db.exec(await migration('20261119232208_init'));
    await db.exec(await migration('20261123190000_two_factor_auth'));
    await db.exec(`
      INSERT INTO "User" ("id", "username", "updatedAt") VALUES ('alice', 'alice', now());
    `);

    const { rows } = await db.query(
      'SELECT "twoFactorAttemptCount", "twoFactorFailures", "twoFactorLastUsedStep", "twoFactorLockedUntil" FROM "User" WHERE "id" = \'alice\'',
    );
    assert.deepEqual(rows, [
      {
        twoFactorAttemptCount: 0,
        twoFactorFailures: 0,
        twoFactorLastUsedStep: null,
        twoFactorLockedUntil: null,
      },
    ]);
  } finally {
    await db.close();
  }
});

test('complete migration history adds user roles without bans while preserving team and chat roles', async () => {
  const db = new PGlite();
  try {
    const migrations = (
      await readdir(new URL('../prisma/migrations', import.meta.url))
    )
      .filter((name) => name !== 'migration_lock.toml')
      .sort();
    for (const name of migrations) {
      await db.exec(await migration(name));
      if (name === '20261119232208_init') {
        await db.exec(`
          INSERT INTO "User" ("id", "username", "updatedAt", "role", "bannedAt", "banReason")
          VALUES ('legacy', 'legacy', now(), 'ADMIN', now(), 'legacy ban');
        `);
      }
    }

    await db.exec(`
      INSERT INTO "User" ("id", "username", "updatedAt")
      VALUES ('new-user', 'new-user', now());
    `);

    const { rows: banColumns } = await db.query(`
      SELECT "column_name"
      FROM information_schema.columns
      WHERE "table_schema" = 'public'
        AND "table_name" = 'User'
        AND "column_name" IN ('bannedAt', 'banReason')
    `);
    assert.deepEqual(banColumns, []);

    const { rows: users } = await db.query(
      'SELECT "id", "username", "role" FROM "User" ORDER BY "id"',
    );
    assert.deepEqual(users, [
      { id: 'legacy', username: 'legacy', role: 'USER' },
      { id: 'new-user', username: 'new-user', role: 'USER' },
    ]);

    const { rows: globalRoles } = await db.query(`
      SELECT "typname" FROM "pg_type" WHERE "typname" = 'GlobalRole'
    `);
    assert.deepEqual(globalRoles, [{ typname: 'GlobalRole' }]);

    const { rows: localRoles } = await db.query(`
      SELECT "table_name", "udt_name"
      FROM information_schema.columns
      WHERE "table_schema" = 'public'
        AND "table_name" IN ('TeamMember', 'ConversationParticipant')
        AND "column_name" = 'role'
      ORDER BY "table_name"
    `);
    assert.deepEqual(localRoles, [
      {
        table_name: 'ConversationParticipant',
        udt_name: 'ConversationParticipantRole',
      },
      { table_name: 'TeamMember', udt_name: 'Role' },
    ]);

    const { rows: roleValues } = await db.query(`
      SELECT "typname", "enumlabel"
      FROM "pg_enum"
      JOIN "pg_type" ON "pg_type"."oid" = "pg_enum"."enumtypid"
      WHERE "typname" IN ('GlobalRole', 'Role', 'ConversationParticipantRole')
      ORDER BY "typname", "enumlabel"
    `);
    assert.deepEqual(roleValues, [
      { typname: 'ConversationParticipantRole', enumlabel: 'ADMIN' },
      { typname: 'ConversationParticipantRole', enumlabel: 'MEMBER' },
      { typname: 'ConversationParticipantRole', enumlabel: 'OWNER' },
      { typname: 'GlobalRole', enumlabel: 'ADMIN' },
      { typname: 'GlobalRole', enumlabel: 'MODERATOR' },
      { typname: 'GlobalRole', enumlabel: 'USER' },
      { typname: 'Role', enumlabel: 'ADMIN' },
      { typname: 'Role', enumlabel: 'OWNER' },
      { typname: 'Role', enumlabel: 'USER' },
    ]);
  } finally {
    await db.close();
  }
});
