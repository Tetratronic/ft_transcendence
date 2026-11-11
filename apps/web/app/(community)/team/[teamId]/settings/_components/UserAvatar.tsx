import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { API_URL } from '@/lib/api'

// Small avatar used in the invite results and the members list.
export default function UserAvatar({ name, imageUrl }: { name: string | null; imageUrl?: string | null }) {
  console.log("name", name,  "image", imageUrl)
  return (
    <Avatar>
      {imageUrl && <AvatarImage src={`${API_URL}/avatar/${imageUrl}`} />}
      <AvatarFallback>{name?.slice(0, 2).toUpperCase() || '?'}</AvatarFallback>
    </Avatar>
  )
}
