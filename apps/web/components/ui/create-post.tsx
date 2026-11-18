"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  Globe,
  ImagePlus,
  Link2,
  LoaderCircle,
  User,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { API_URL } from "@/lib/api";
import {
  createPost,
  getCategories,
  updatePost,
  uploadPostImage,
  type Category,
  type Post,
} from "@/lib/posts-api";

// TODO(auth): pass the logged-in user's username/avatar from the auth context.
// The placeholders below are intentional until the auth owner exposes that data.
export type CreatePostProps = {
  className?: string;
  username?: string;
  avatarUrl?: string;
  /** When present the composer edits this post instead of creating a new one. */
  post?: Post;
  onClose?: () => void;
  onCreated?: (id: string) => void;
  onUpdated?: (post: Post) => void;
};

const CATEGORY_ORDER = ["ctf", "news", "learning", "general"];

function categoryRank(slug: string) {
  const index = CATEGORY_ORDER.indexOf(slug);
  return index === -1 ? CATEGORY_ORDER.length : index;
}

export function CreatePost({
  className,
  username,
  avatarUrl,
  post,
  onClose,
  onCreated,
  onUpdated,
}: CreatePostProps) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const editing = Boolean(post);

  const [content, setContent] = useState(post?.content ?? "");
  const [categoryId, setCategoryId] = useState(post?.categoryId ?? "");
  const [categories, setCategories] = useState<Category[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoryAttempt, setCategoryAttempt] = useState(0);
  const [categoryError, setCategoryError] = useState<string | null>(null);

  const [imageUrl, setImageUrl] = useState<string | null>(post?.imageUrl ?? null);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    setCategoriesLoading(true);
    setCategoryError(null);

    getCategories(controller.signal)
      .then((data) => {
        if (controller.signal.aborted) return;
        setCategories(
          [...data]
            .filter((category) => category.slug !== "team")
            .sort((a, b) => categoryRank(a.slug) - categoryRank(b.slug))
        );
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setCategoryError(
          err instanceof Error ? err.message : "Could not load categories.",
        );
      })
      .finally(() => {
        if (!controller.signal.aborted) setCategoriesLoading(false);
      });

    return () => controller.abort();
  }, [categoryAttempt]);

  const canSubmit =
    content.trim().length > 0 &&
    Boolean(categoryId) &&
    !submitting &&
    !uploading;

  function handleClose() {
    if (onClose) {
      onClose();
      return;
    }
    router.back();
  }

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      if (onClose) onClose();
      else router.back();
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose, router]);

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setUploading(true);
    setError(null);
    try {
      const result = await uploadPostImage(file);
      setImageUrl(result.imageUrl);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Could not upload image.");
    } finally {
      setUploading(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;

    setSubmitting(true);
    setError(null);
    try {
      if (post) {
        const updated = await updatePost(post.id, {
          content: content.trim(),
          categoryId,
          imageUrl,
        });
        onUpdated?.(updated);
        return;
      }

      const created = await createPost({
        content: content.trim(),
        categoryId,
        imageUrl: imageUrl ?? undefined,
      });
      if (onCreated) {
        onCreated(created.id);
      } else {
        router.push(`/dashboard/posts/${created.id}`);
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : post
            ? "Could not save your changes."
            : "Could not publish your post.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleAddLink() {
    setContent((value) => (value ? `${value} https://` : "https://"));
  }

  return (
    <div
      onClick={handleClose}
      className={cn(
        "fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-post-overlay p-4 pt-20",
        className,
      )}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={editing ? "Edit post" : "Create post"}
        className="relative w-full max-w-[600px] rounded-2xl bg-post-card p-4 text-post-text shadow-2xl"
      >
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close"
            className="grid size-9 place-items-center rounded-full text-post-text transition-colors hover:bg-post-hover"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
          <span className="text-[15px] font-bold text-post-blue">
            {editing ? "Edit post" : "Drafts"}
          </span>
        </div>

        <div className="mt-3 flex gap-3">
          <div className="size-10 shrink-0">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={avatarUrl}
                alt=""
                width={40}
                height={40}
                className="size-10 rounded-full border border-post-border object-cover"
              />
            ) : (
              <span className="grid size-10 place-items-center rounded-full bg-post-disabled text-post-dim">
                {username ? (
                  <span className="text-sm font-bold text-post-text">
                    {username.slice(0, 2).toUpperCase()}
                  </span>
                ) : (
                  <User className="size-5" aria-hidden="true" />
                )}
              </span>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <textarea
              value={content}
              onChange={(event) => setContent(event.target.value)}
              placeholder="What's happening?"
              maxLength={50000}
              required
              disabled={submitting}
              className="mt-2 min-h-32 w-full resize-none bg-transparent text-xl leading-7 text-post-text outline-none placeholder:text-post-dim disabled:opacity-60"
            />

            {imageUrl && (
              <div className="relative mt-2 w-fit">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`${API_URL}${imageUrl}`}
                  alt="Selected upload"
                  className="max-h-80 rounded-2xl border border-post-border object-cover"
                />
                <button
                  type="button"
                  onClick={() => setImageUrl(null)}
                  aria-label="Remove image"
                  className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-black/70 text-post-white transition-colors hover:bg-black"
                >
                  <X className="size-4" aria-hidden="true" />
                </button>
              </div>
            )}

            <div className="mt-3">
              <div className="relative inline-flex items-center">
                <Globe
                  className="pointer-events-none absolute left-3 size-4 text-post-blue"
                  aria-hidden="true"
                />
                <select
                  value={categoryId}
                  onChange={(event) => setCategoryId(event.target.value)}
                  disabled={categoriesLoading || submitting || categories.length === 0}
                  aria-label="Category"
                  className="appearance-none rounded-full border border-post-blue/40 bg-post-blue/10 py-1 pl-9 pr-8 text-sm font-bold text-post-blue outline-none disabled:opacity-50"
                >
                  <option value="" disabled>
                    {categoriesLoading ? "Loading..." : "Category"}
                  </option>
                  {categories.map((category) => (
                    <option
                      key={category.id}
                      value={category.id}
                      className="bg-post-card font-normal text-post-text"
                    >
                      {category.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="pointer-events-none absolute right-2 size-4 text-post-blue"
                  aria-hidden="true"
                />
              </div>

              {categoryError && (
                <p role="alert" className="mt-2 text-xs text-red-500">
                  {categoryError}{" "}
                  <button
                    type="button"
                    onClick={() => setCategoryAttempt((value) => value + 1)}
                    className="underline"
                  >
                    Retry
                  </button>
                </p>
              )}
            </div>
          </div>
        </div>

        {error && (
          <p role="alert" className="mt-3 text-sm text-red-500">
            {error}
          </p>
        )}

        <div className="mt-3 flex items-center justify-between border-t border-post-border pt-3">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={uploading || submitting}
              aria-label="Add image"
              className="grid size-9 place-items-center rounded-full text-post-blue transition-colors hover:bg-post-blue/10 disabled:opacity-50"
            >
              {uploading ? (
                <LoaderCircle className="size-5 animate-spin" aria-hidden="true" />
              ) : (
                <ImagePlus className="size-5" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={handleAddLink}
              disabled={submitting}
              aria-label="Add link"
              className="grid size-9 place-items-center rounded-full text-post-blue transition-colors hover:bg-post-blue/10 disabled:opacity-50"
            >
              <Link2 className="size-5" aria-hidden="true" />
            </button>

            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/gif,image/webp"
              onChange={handleFile}
              className="hidden"
            />
          </div>

          <button
            type="submit"
            disabled={!canSubmit}
            className={cn(
              "inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[15px] font-bold transition-colors",
              canSubmit
                ? "bg-post-blue text-post-white hover:bg-post-blue/90"
                : "cursor-not-allowed bg-post-disabled text-post-dim",
            )}
          >
            {submitting && (
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
            )}
            {submitting
              ? editing
                ? "Saving..."
                : "Posting..."
              : editing
                ? "Save"
                : "Post"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default CreatePost;
