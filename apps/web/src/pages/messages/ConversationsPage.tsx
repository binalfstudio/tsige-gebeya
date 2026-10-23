import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { MessageSquare, Search } from 'lucide-react'
import { useConversations } from '@/hooks/useMessages'
import { useMe } from '@/hooks/useAuth'
import { PageSpinner, Skeleton } from '@/components/ui/Spinner'
import { EmptyState } from '@/components/ui/EmptyState'
import { getPrimaryImage, timeAgo } from '@/lib/utils'
import { cn } from '@/lib/utils'

export function ConversationsPage() {
  const { t }          = useTranslation()
  const { data: me }   = useMe()
  const { data, isLoading } = useConversations()
  const [search, setSearch] = useState('')
  const navigate            = useNavigate()

  if (isLoading) return <PageSpinner />

  const conversations = (data?.data ?? []).filter((conv) => {
    if (!search.trim()) return true
    const other = conv.participants.find((p) => p.userId !== me?.id)?.user
    const name  = `${other?.firstName ?? ''} ${other?.lastName ?? ''}`.toLowerCase()
    const title = conv.listing?.title?.toLowerCase() ?? ''
    const q     = search.toLowerCase()
    return name.includes(q) || title.includes(q)
  })

  return (
    <div className="container py-6 max-w-2xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-bold text-gray-900 flex items-center gap-2">
          <MessageSquare size={20} className="text-brand-600" />
          {t('nav.messages')}
        </h1>
        {(data?.pagination.total ?? 0) > 0 && (
          <span className="text-sm text-gray-400">{data?.pagination.total} conversations</span>
        )}
      </div>

      {/* Search */}
      {(data?.data.length ?? 0) > 0 && (
        <div className="relative mb-4">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search conversations…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input pl-9 text-sm"
          />
        </div>
      )}

      {/* List */}
      {isLoading ? (
        <div className="space-y-3">
          {[1,2,3].map((i) => (
            <div key={i} className="flex items-center gap-3 p-4 bg-white rounded-xl border border-gray-200">
              <Skeleton className="w-12 h-12 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-1/3" />
                <Skeleton className="h-3 w-2/3" />
              </div>
            </div>
          ))}
        </div>
      ) : conversations.length === 0 ? (
        <EmptyState
          icon={MessageSquare}
          title="No conversations yet"
          description="Start a conversation by messaging a seller from any listing."
          action={{ label: 'Browse Listings', onClick: () => navigate('/search') }}
        />
      ) : (
        <div className="space-y-2">
          {conversations.map((conv) => {
            const other = conv.participants.find((p) => p.userId !== me?.id)
            const myPart = conv.participants.find((p) => p.userId === me?.id)
            const hasUnread = (myPart?.unreadCount ?? 0) > 0
            const lastMsg = conv.lastMessage
            const listingImg = getPrimaryImage(conv.listing?.images)

            return (
              <Link
                key={conv.id}
                to={`/conversations/${conv.id}`}
                className={cn(
                  'flex items-center gap-3 p-4 rounded-xl border transition-all',
                  'hover:shadow-sm hover:-translate-y-px',
                  hasUnread
                    ? 'bg-brand-50 border-brand-200'
                    : 'bg-white border-gray-200',
                )}
              >
                {/* Avatar */}
                <div className="relative shrink-0">
                  <div className="w-12 h-12 rounded-full bg-brand-100 flex items-center justify-center text-brand-700 font-bold text-lg">
                    {other?.user.firstName[0]?.toUpperCase() ?? '?'}
                  </div>
                  {hasUnread && (
                    <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-brand-600 rounded-full text-white text-[9px] flex items-center justify-center font-bold">
                      {myPart!.unreadCount > 9 ? '9+' : myPart!.unreadCount}
                    </span>
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <p className={cn('text-sm', hasUnread ? 'font-bold text-gray-900' : 'font-medium text-gray-700')}>
                      {other?.user.firstName} {other?.user.lastName}
                    </p>
                    {lastMsg && (
                      <span className="text-xs text-gray-400 shrink-0 ml-2">{timeAgo(lastMsg.createdAt)}</span>
                    )}
                  </div>

                  {conv.listing && (
                    <p className="text-xs text-brand-600 truncate mb-0.5">
                      Re: {conv.listing.title}
                    </p>
                  )}

                  <p className={cn('text-xs truncate', hasUnread ? 'text-gray-700 font-medium' : 'text-gray-400')}>
                    {lastMsg
                      ? (lastMsg.senderId === me?.id ? 'You: ' : '') + lastMsg.content
                      : 'No messages yet'}
                  </p>
                </div>

                {/* Listing thumbnail */}
                {conv.listing && (
                  <img
                    src={listingImg}
                    alt=""
                    className="w-10 h-10 rounded-lg object-cover bg-gray-100 shrink-0"
                  />
                )}
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
