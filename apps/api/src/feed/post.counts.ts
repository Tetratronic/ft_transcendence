
// ─────────────────────────────────────────────────────────────
// TODO(TEAMMATES — likes & comments): I need from you:
//   1. model Like    { id, userId, postId, @@unique([userId, postId]) }
//   2. model Comment { id, userId, postId, content, createdAt }
//   3. on Post:  likes Like[]   and   comments Comment[]
// Once those exist, replace ONLY the body of attachCounts() with a
// real prisma._count query. The signature and every caller stay the same.
// ─────────────────────────────────────────────────────────────

export type PostCounts = { likeCount: number; commentCount: number };

export async function attachCounts<T extends { id: string }>(
    posts: T[],
): Promise<(T & PostCounts)[]> {
    // STUB: everyone looks unloved and comment-less until their models land.
    return posts.map((post) => ({ ...post, likeCount: 0, commentCount: 0 }));
}
