"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { createPost, getCategories } from "@/lib/posts-api";

const TEAM_CATEGORY_SLUG = "team";

export default function PostForm({ teamId }: { teamId: string }) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [teamCategoryId, setTeamCategoryId] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    getCategories(controller.signal)
      .then((categories) => {
        if (controller.signal.aborted) return;
        const teamCategory = categories.find((cat) => cat.slug === TEAM_CATEGORY_SLUG);
        if (!teamCategory) {
          setMessage('The "Team" category is missing. Run the database seed.');
          return;
        }
        setTeamCategoryId(teamCategory.id);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted || (error as Error)?.name === "AbortError") return;
        setMessage(error instanceof Error ? error.message : "Could not load the team category.");
      });

    return () => controller.abort();
  }, []);

  async function handlePost() {
    if (text.trim() === "") {
      setMessage("Write something first.");
      return;
    }
    if (!teamCategoryId) {
      setMessage('The "Team" category is not available yet.');
      return;
    }

    setLoading(true);
    setMessage("");

    try {
      await createPost({
        content: text.trim(),
        teamId,
        categoryId: teamCategoryId,
      });
      setText("");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not post. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardContent className="space-y-3">
        <Textarea
          placeholder="Post text here..."
          rows={5}
          value={text}
          onChange={(event) => setText(event.target.value)}
        />

        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">{message}</p>

          <Button onClick={() => void handlePost()} disabled={loading || !teamCategoryId}>
            {loading ? "Posting..." : "Post"}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
