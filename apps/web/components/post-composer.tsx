"use client";

import { useState, type FormEvent } from "react";
import { ArrowUpRight, LoaderCircle, PenLine } from "lucide-react";
import { apiFetch } from "@/lib/api-client";
import { useApiResource } from "@/hooks/use-api-resource";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";

type Category = { id: string; name: string };

export function PostComposer({ username, onPublished }: { username: string; onPublished: () => void }) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [published, setPublished] = useState(false);
  const categories = useApiResource<Category[]>(open ? "/categories" : null);
  const categoryItems = [{ label: "Choose a topic", value: null }, ...(categories.data ?? []).map((category) => ({ label: category.name, value: category.id }))];

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !categoryId || title.trim().length < 3 || !content.trim()) return;
    setPending(true);
    setError(null);
    try {
      const response = await apiFetch("/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), content: content.trim(), categoryId }),
      });
      if (!response.ok) throw new Error(response.status === 401 ? "Your session has expired. Sign in again to publish." : "Your post couldn't be published. Your draft is still here; please try again.");
      setOpen(false);
      setTitle("");
      setContent("");
      setCategoryId(null);
      setPublished(true);
      onPublished();
    } catch (error: unknown) {
      setError(error instanceof Error ? error.message : "Couldn't publish your post. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section id="compose" aria-label="Write a post" className="scroll-mt-20 px-4 py-5 sm:px-6">
      <div className="flex items-center gap-3">
        <Avatar size="lg"><AvatarFallback>{username.slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
        <Button variant="ghost" className="h-12 min-w-0 flex-1 justify-start overflow-hidden" onClick={() => { setPublished(false); setOpen(true); }}>
          <span className="truncate">What are you working on?</span>
        </Button>
        <Button className="rounded-full px-5" onClick={() => { setPublished(false); setOpen(true); }}><PenLine data-icon="inline-start" />Post</Button>
      </div>
      <p className="mt-3 pl-13 text-xs leading-5 text-muted-foreground">A finding, a writeup, a question. Start a conversation.</p>
      {published && <p role="status" className="mt-3 text-sm">Your post is published.</p>}

      <Sheet open={open} onOpenChange={(value) => { if (!pending) setOpen(value); }}>
        <SheetContent className="dark app-theme w-full! overflow-y-auto sm:max-w-lg">
          <SheetHeader>
            <SheetTitle>Share with the community</SheetTitle>
            <SheetDescription>Good notes help everyone get a little better.</SheetDescription>
          </SheetHeader>
          <form onSubmit={publish} className="flex flex-col gap-6 px-4 pb-6">
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="post-title">Title</FieldLabel>
                <Input id="post-title" name="title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Give your finding a title" required minLength={3} maxLength={200} disabled={pending} />
              </Field>
              <Field>
                <FieldLabel htmlFor="post-category">Topic</FieldLabel>
                <Select items={categoryItems} value={categoryId} onValueChange={setCategoryId} disabled={pending || categories.loading || !categories.data?.length}>
                  <SelectTrigger id="post-category" className="w-full"><SelectValue /></SelectTrigger>
                  <SelectContent className="dark app-theme"><SelectGroup>{(categories.data ?? []).map((category) => <SelectItem key={category.id} value={category.id}>{category.name}</SelectItem>)}</SelectGroup></SelectContent>
                </Select>
                {categories.loading && <p role="status" className="text-sm text-muted-foreground">Loading topics…</p>}
                {categories.error && <Alert><AlertDescription>{categories.error} <Button type="button" variant="link" size="sm" onClick={categories.reload}>Retry</Button></AlertDescription></Alert>}
                {!categories.loading && !categories.error && categories.data?.length === 0 && <p className="text-sm text-muted-foreground">No topics are available yet. Please check back later.</p>}
              </Field>
              <Field>
                <FieldLabel htmlFor="post-content">Your post</FieldLabel>
                <Textarea id="post-content" name="content" value={content} onChange={(event) => setContent(event.target.value)} placeholder="Share what you learned…" className="min-h-56 resize-y" required maxLength={50000} disabled={pending} />
              </Field>
            </FieldGroup>
            {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" disabled={pending} onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit" disabled={pending || !categoryId || title.trim().length < 3 || !content.trim()}>{pending ? <LoaderCircle data-icon="inline-start" className="animate-spin motion-reduce:animate-none" /> : <ArrowUpRight data-icon="inline-start" />}{pending ? "Publishing…" : "Publish post"}</Button>
            </div>
          </form>
        </SheetContent>
      </Sheet>
    </section>
  );
}
