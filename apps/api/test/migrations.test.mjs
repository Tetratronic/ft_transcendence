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
