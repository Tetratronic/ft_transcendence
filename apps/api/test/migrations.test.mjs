import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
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

test('removing the superadmin role promotes existing superadmins to admin', async () => {
  const db = new PGlite();
  try {
    await db.exec(await migration('20261119232208_init'));
    await db.exec(`
      INSERT INTO "User" ("id", "username", "updatedAt", "role") VALUES
        ('super1', 'super1', now(), 'SUPERADMIN'),
        ('super2', 'super2', now(), 'SUPERADMIN'),
        ('admin1', 'admin1', now(), 'ADMIN'),
        ('user1', 'user1', now(), 'USER');
    `);
    await db.exec(await migration('20261123130000_remove_superadmin_role'));

    const { rows } = await db.query('SELECT "id", "role" FROM "User" ORDER BY "id"');
    assert.deepEqual(rows, [
      { id: 'admin1', role: 'ADMIN' },
      { id: 'super1', role: 'ADMIN' },
      { id: 'super2', role: 'ADMIN' },
      { id: 'user1', role: 'USER' },
    ]);

    await assert.rejects(
      db.exec(`UPDATE "User" SET "role" = 'SUPERADMIN' WHERE "id" = 'user1'`),
    );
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

test('two-factor recovery codes migration adds table, unique hash per user, and cascades on user delete', async () => {
  const db = new PGlite();
  try {
    await db.exec(await migration('20261119232208_init'));
    await db.exec(await migration('20261123190000_two_factor_auth'));
    await db.exec(await migration('20261128100000_two_factor_recovery_codes'));
    await db.exec(`
      INSERT INTO "User" ("id", "username", "updatedAt") VALUES ('alice', 'alice', now());
      INSERT INTO "TwoFactorRecoveryCode" ("id", "userId", "codeHash") VALUES ('rc1', 'alice', 'hash1');
    `);

    await assert.rejects(
      db.exec(`
        INSERT INTO "TwoFactorRecoveryCode" ("id", "userId", "codeHash") VALUES ('rc2', 'alice', 'hash1');
      `),
    );

    await db.exec(`DELETE FROM "User" WHERE "id" = 'alice'`);
    const { rows } = await db.query('SELECT "id" FROM "TwoFactorRecoveryCode"');
    assert.deepEqual(rows, []);
  } finally {
    await db.close();
  }
});
