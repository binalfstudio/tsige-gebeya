import { useState, useRef, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { Send, ArrowLeft, CheckCheck } from 'lucide-react'
import { useMessages, useConversation, useSendMessage } from '@/hooks/useMessages'
import { useMe } from '@/hooks/useAuth'
import { PageSpinner } from '@/components/ui/Spinner'
import { Button } from '@/components/ui/Button'
import { formatPrice, timeAgo, getPrimaryImage } from '@/lib/utils'
import { cn } from '@/lib/utils'

export function ChatPage() {
  const { id }         = useParams<{ id: string }>()
  const { data: me }   = useMe()
  const { data: conv } = useConversation(id ?? '')
  const { data: msgData, isLoading } = useMessages(id ?? '')
  const sendMut        = useSendMessage(id ?? '')

  const [content, setContent] = useState('')
  const bottomRef = useRef<HTMLDivElement>(null)
  const inputRef  = useRef<HTMLTextAreaElement>(null)

  // Scroll to bottom when messages change
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [msgData?.data.length])

  function handleSend() {
    const text = content.trim()
    if (!text || sendMut.isPending) return
    setContent('')
    sendMut.mutate(text)
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSend()
    }
  }

  if (isLoading) return <PageSpinner />

  const other    = conv?.participants.find((p) => p.userId !== me?.id)
  const messages = msgData?.data ?? []

  return (
    <div className="flex flex-col h-[calc(100vh-64px)]">

      {/* ── Header ──────────────────────────────────────────── */}
      <div className="bg-white border-b border-gray-200 px-4 py-3 flex items-center gap-3">
        <Link to="/conversations" className="text-gray-500 hover:text-gray-900 transition-colors p-1 -ml-1 rounded">
          <ArrowLeft size={20} />
        </Link>

        {/* Other user avatar */}
        <div className="w-9 h-9 rounded-full bg-brand-100 flex items-center justify-center text-brand-700 font-bold text-sm shrink-0">
          {other?.user.firstName[0]?.toUpperCase() ?? '?'}
        </div>

        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-gray-900 truncate">
            {other?.user.firstName} {other?.user.lastName}
          </p>
          {conv?.listing && (
            <p className="text-xs text-brand-600 truncate">
              Re: {conv.listing.title}
            </p>
          )}
        </div>

        {/* Listing thumbnail in header */}
        {conv?.listing && (
          <Link to={`/listings/${conv.listingId ?? ''}`} className="shrink-0">
            <div className="flex items-center gap-2 bg-gray-50 rounded-lg px-3 py-1.5 border border-gray-200 hover:bg-gray-100 transition-colors">
              <img
                src={getPrimaryImage(conv.listing.images)}
                alt=""
                className="w-8 h-8 rounded object-cover bg-gray-100"
              />
              <div>
                <p className="text-xs font-medium text-gray-700 line-clamp-1 max-w-[120px]">{conv.listing.title}</p>
                <p className="text-xs text-brand-600 font-semibold">{formatPrice(conv.listing.price)}</p>
              </div>
            </div>
          </Link>
        )}
      </div>

      {/* ── Messages ────────────────────────────────────────── */}
      <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-gray-50">
        {messages.length === 0 && (
          <div className="text-center py-12">
            <p className="text-sm text-gray-400">No messages yet. Say hello!</p>
          </div>
        )}

        {messages.map((msg, i) => {
          const isMe   = msg.senderId === me?.id
          const prev   = messages[i - 1]
          const showTime = !prev || new Date(msg.createdAt).getTime() - new Date(prev.createdAt).getTime() > 5 * 60_000

          return (
            <div key={msg.id}>
              {/* Time separator */}
              {showTime && (
                <div className="text-center my-3">
                  <span className="text-xs text-gray-400 bg-gray-100 px-3 py-1 rounded-full">
                    {timeAgo(msg.createdAt)}
                  </span>
                </div>
              )}

              <div className={cn('flex items-end gap-2', isMe ? 'justify-end' : 'justify-start')}>
                {/* Other user avatar (only for their messages) */}
                {!isMe && (
                  <div className="w-6 h-6 rounded-full bg-brand-100 flex items-center justify-center text-brand-700 text-xs font-bold shrink-0 mb-0.5">
                    {msg.sender.firstName[0]}
                  </div>
                )}

                {/* Bubble */}
                <div
                  className={cn(
                    'max-w-[72%] rounded-2xl px-4 py-2.5 text-sm shadow-sm',
                    isMe
                      ? 'bg-brand-600 text-white rounded-br-sm'
                      : 'bg-white text-gray-900 rounded-bl-sm border border-gray-200',
                  )}
                >
                  <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                  <div className={cn('flex items-center gap-1 mt-1', isMe ? 'justify-end' : 'justify-start')}>
                    <span className={cn('text-[10px]', isMe ? 'text-brand-200' : 'text-gray-400')}>
                      {new Date(msg.createdAt).toLocaleTimeString('en-ET', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    {isMe && (
                      <CheckCheck size={11} className={msg.status === 'READ' ? 'text-brand-200' : 'text-brand-300'} />
                    )}
                  </div>
                </div>
              </div>
            </div>
          )
        })}

        <div ref={bottomRef} />
      </div>

      {/* ── Input bar ───────────────────────────────────────── */}
      <div className="bg-white border-t border-gray-200 px-4 py-3">
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message… (Enter to send)"
            rows={1}
            className={cn(
              'flex-1 resize-none rounded-xl border border-gray-300 px-3 py-2 text-sm',
              'focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500',
              'max-h-32 overflow-y-auto transition-colors',
            )}
            style={{ minHeight: '40px' }}
            onInput={(e) => {
              const t = e.target as HTMLTextAreaElement
              t.style.height = 'auto'
              t.style.height = Math.min(t.scrollHeight, 128) + 'px'
            }}
          />
          <Button
            onClick={handleSend}
            disabled={!content.trim()}
            loading={sendMut.isPending}
            size="md"
            className="shrink-0"
            aria-label="Send message"
          >
            <Send size={16} />
          </Button>
        </div>
        <p className="text-xs text-gray-400 mt-1.5 text-center">
          Shift+Enter for new line · Enter to send
        </p>
      </div>
    </div>
  )
}
