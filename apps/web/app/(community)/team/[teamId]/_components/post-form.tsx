"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { createPost } from "../_lib/team-api"

// Only a box to write a post. It does NOT list posts.
// Shown to admins and members only.
export default function PostForm({ teamId }: { teamId: string }) {
  const [text, setText] = useState("")
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState("")

  async function handlePost() {
    if (text.trim() === "") {
      setMessage("Write something first.")
      return
    }

    setLoading(true)
    setMessage("")

    try {
      await createPost(teamId, text)
      setText("") // clear the box
      setMessage("Posted!")
    } catch {
      setMessage("Could not post. Try again.")
    }

    setLoading(false)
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
          <Button onClick={handlePost} disabled={loading}>
            {loading ? "Posting..." : "Post"}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
