'use client'

import { useEffect, useState } from 'react'
import { UserRoundCheck, UserRoundPlus } from 'lucide-react'

import {
  acceptFriendRequest,
  getBlockedUsers,
  getFriends,
  sendFriendRequest,
} from '@/app/(community)/friends/friends-api'
import type {
  IncomingFriendRequest,
  OutgoingFriendRequest,
} from '@/app/(community)/friends/types'
import { Button } from '@/components/ui/button'
import { useCurrentUser } from '@/hooks/use-current-user'
import { apiFetch } from '@/lib/api-client'

type FriendRelation =
  | { status: 'loading' }
  | { status: 'none' }
  | { status: 'friends' }
  | { status: 'outgoing' }
  | { status: 'incoming'; requestId: string }
  | { status: 'blocked' }
  | { status: 'error' }

export default function InviteFeat({ targetUserId }: { targetUserId: string | null }) {
  const { user: currentUser, loading: currentUserLoading } = useCurrentUser()
  const [relationState, setRelationState] = useState<{
    key: string
    relation: FriendRelation
  } | null>(null)
  const [friendBusy, setFriendBusy] = useState(false)
  const [friendErrorState, setFriendErrorState] = useState<{
    key: string
    message: string
  } | null>(null)

  const isOwnProfile = Boolean(currentUser && targetUserId && currentUser.id === targetUserId)
  const relationKey =
    !currentUserLoading && currentUser && targetUserId && !isOwnProfile
      ? `${currentUser.id}:${targetUserId}`
      : null

  useEffect(() => {
    if (!relationKey || !targetUserId) return

    let active = true
    const controller = new AbortController()

    ;(async () => {
      const [friendsRes, blockedRes, outgoingRes, incomingRes] = await Promise.allSettled([
        getFriends(),
        getBlockedUsers(),
        apiFetch('/friends/requests/outgoing', { signal: controller.signal }).then((r) =>
          r.ok ? (r.json() as Promise<OutgoingFriendRequest[]>) : [],
        ),
        apiFetch('/friends/requests/pending', { signal: controller.signal }).then((r) =>
          r.ok ? (r.json() as Promise<IncomingFriendRequest[]>) : [],
        ),
      ])
      if (!active || controller.signal.aborted) return

      const friends =
        friendsRes.status === 'fulfilled' && Array.isArray(friendsRes.value)
          ? friendsRes.value
          : []
      const blocked =
        blockedRes.status === 'fulfilled' && Array.isArray(blockedRes.value)
          ? blockedRes.value
          : []
      const outgoing =
        outgoingRes.status === 'fulfilled' && Array.isArray(outgoingRes.value)
          ? outgoingRes.value
          : []
      const incoming =
        incomingRes.status === 'fulfilled' && Array.isArray(incomingRes.value)
          ? incomingRes.value
          : []

      if (friends.some((f) => f.friend?.id === targetUserId)) {
        setRelationState({ key: relationKey, relation: { status: 'friends' } })
        return
      }
      if (blocked.some((b) => b.user?.id === targetUserId)) {
        setRelationState({ key: relationKey, relation: { status: 'blocked' } })
        return
      }
      if (outgoing.some((r) => r.addresseeId === targetUserId)) {
        setRelationState({ key: relationKey, relation: { status: 'outgoing' } })
        return
      }
      const incomingReq = incoming.find((r) => r.requesterId === targetUserId)
      if (incomingReq) {
        setRelationState({
          key: relationKey,
          relation: { status: 'incoming', requestId: incomingReq.id },
        })
        return
      }

      setRelationState({ key: relationKey, relation: { status: 'none' } })
    })()

    return () => {
      active = false
      controller.abort()
    }
  }, [relationKey, targetUserId])

  const friendRelation: FriendRelation =
    relationKey && relationState?.key === relationKey
      ? relationState.relation
      : { status: 'loading' }
  const friendError =
    relationKey && friendErrorState?.key === relationKey ? friendErrorState.message : null

  async function handleInviteFriend() {
    if (!targetUserId || !relationKey || friendBusy) return
    setFriendBusy(true)
    setFriendErrorState(null)
    try {
      await sendFriendRequest(targetUserId)
      setRelationState({ key: relationKey, relation: { status: 'outgoing' } })
    } catch (error) {
      setFriendErrorState({
        key: relationKey,
        message: error instanceof Error ? error.message : 'Unable to send friend request.',
      })
    } finally {
      setFriendBusy(false)
    }
  }

  async function handleAcceptFriend(requestId: string) {
    if (!relationKey || friendBusy) return
    setFriendBusy(true)
    setFriendErrorState(null)
    try {
      await acceptFriendRequest(requestId)
      setRelationState({ key: relationKey, relation: { status: 'friends' } })
    } catch (error) {
      setFriendErrorState({
        key: relationKey,
        message: error instanceof Error ? error.message : 'Unable to accept friend request.',
      })
    } finally {
      setFriendBusy(false)
    }
  }

  const showFriendAction =
    !currentUserLoading &&
    Boolean(currentUser) &&
    Boolean(targetUserId) &&
    !isOwnProfile &&
    (friendRelation.status === 'none' ||
      friendRelation.status === 'friends' ||
      friendRelation.status === 'outgoing' ||
      friendRelation.status === 'incoming')

  if (!showFriendAction) return null

  return (
    <div className="flex flex-col items-center gap-1.5 sm:shrink-0 sm:items-end">
      {friendRelation.status === 'friends' && (
        <Button size="sm" variant="outline" disabled>
          <UserRoundCheck data-icon="inline-start" />
          Friends
        </Button>
      )}
      {friendRelation.status === 'none' && (
        <Button size="sm" disabled={friendBusy} onClick={() => void handleInviteFriend()}>
          <UserRoundPlus data-icon="inline-start" />
          {friendBusy ? 'Sending…' : 'Invite friend'}
        </Button>
      )}
      {friendRelation.status === 'outgoing' && (
        <Button size="sm" variant="outline" disabled>
          Request sent
        </Button>
      )}
      {friendRelation.status === 'incoming' && (
        <Button
          size="sm"
          disabled={friendBusy}
          onClick={() => void handleAcceptFriend(friendRelation.requestId)}
        >
          <UserRoundCheck data-icon="inline-start" />
          {friendBusy ? 'Accepting…' : 'Accept request'}
        </Button>
      )}
      {friendError && <p className="text-xs text-destructive">{friendError}</p>}
    </div>
  )
}
