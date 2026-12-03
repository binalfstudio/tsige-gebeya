import React, { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import {
  fetchAdminAIUsage,
  testListingAssist,
  testBuyerAssist,
  testModerate,
} from '../api/admin.api'
import { StatCard } from '../components/ui/StatCard'
import { Badge } from '../components/ui/Badge'
import {
  Sparkles,
  Bot,
  ShieldCheck,
  Search,
  PenTool,
  Clock,
  Zap,
  CheckCircle2,
  AlertTriangle,
  Loader2,
} from 'lucide-react'

export const AIPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'overview' | 'drafter' | 'buyer' | 'moderation'>('overview')

  // Drafter state
  const [draftPrompt, setDraftPrompt] = useState('Samsung Galaxy S24 Ultra 256GB Titanium Black in brand new sealed condition, 85000 birr')
  const [draftLang, setDraftLang] = useState<'en' | 'am' | 'mixed'>('en')
  const [draftResult, setDraftResult] = useState<any>(null)

  // Buyer assistant state
  const [buyerQuery, setBuyerQuery] = useState('Find me a Toyota car in Addis Ababa')
  const [buyerResult, setBuyerResult] = useState<any>(null)

  // Moderation state
  const [modTitle, setModTitle] = useState('Modern Smartphone Case')
  const [modDesc, setModDesc] = useState('Durable shockproof cover for iPhone 15')
  const [modCategory, setModCategory] = useState('Electronics')
  const [modPrice, setModPrice] = useState('1200')
  const [modResult, setModResult] = useState<any>(null)

  const { data: usage, isLoading } = useQuery({
    queryKey: ['admin-ai-usage'],
    queryFn: fetchAdminAIUsage,
    refetchInterval: 15000,
  })

  // Mutations
  const draftMutation = useMutation({
    mutationFn: () => testListingAssist(draftPrompt, draftLang),
    onSuccess: (data) => setDraftResult(data.draft),
  })

  const buyerMutation = useMutation({
    mutationFn: () => testBuyerAssist(buyerQuery),
    onSuccess: (data) => setBuyerResult(data),
  })

  const modMutation = useMutation({
    mutationFn: () =>
      testModerate({
        title: modTitle,
        description: modDesc,
        categoryName: modCategory,
        price: parseFloat(modPrice) || 100,
      }),
    onSuccess: (data) => setModResult(data),
  })

  return (
    <div className="space-y-6">
      {/* ── Tab Bar ─────────────────────────────────────────── */}
      <div className="bg-white p-3 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
        <div className="flex items-center gap-1">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors ${
              activeTab === 'overview'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Bot size={15} />
            <span>AI Usage & Audits</span>
          </button>
          <button
            onClick={() => setActiveTab('drafter')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors ${
              activeTab === 'drafter'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <PenTool size={15} />
            <span>Listing Drafter</span>
          </button>
          <button
            onClick={() => setActiveTab('buyer')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors ${
              activeTab === 'buyer'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Search size={15} />
            <span>Buyer Assistant</span>
          </button>
          <button
            onClick={() => setActiveTab('moderation')}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors ${
              activeTab === 'moderation'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <ShieldCheck size={15} />
            <span>Policy Moderation</span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-2xs text-slate-500 font-semibold pr-3">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Multi-Provider Intelligence</span>
        </div>
      </div>

      {/* ── TAB 1: OVERVIEW & AUDITS ─────────────────────────── */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
            <StatCard
              title="Total AI Invocations"
              value={usage?.totalRequests ?? 0}
              subtitle="All platform modules"
              icon={<Sparkles size={20} />}
              color="emerald"
            />
            <StatCard
              title="Execution Success"
              value={`${usage?.successRate ?? 100}%`}
              subtitle={`${usage?.failedRequests ?? 0} failed requests`}
              icon={<CheckCircle2 size={20} />}
              color="blue"
            />
            <StatCard
              title="Tokens Consumed"
              value={(usage?.totalTokens ?? 0).toLocaleString()}
              subtitle="Prompt + candidate tokens"
              icon={<Zap size={20} />}
              color="indigo"
            />
            <StatCard
              title="Average Latency"
              value={`${usage?.avgDurationMs ?? 0} ms`}
              subtitle="Response roundtrip"
              icon={<Clock size={20} />}
              color="amber"
            />
          </div>

          {/* Audit Logs Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h4 className="font-bold text-sm text-slate-800">Real-Time AI Request Audit Log</h4>
                <p className="text-2xs text-slate-400">System records for auditability & seller protections</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100">
                  <tr>
                    <th className="py-3 px-4">Request Type</th>
                    <th className="py-3 px-4">Provider / Engine</th>
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Tokens</th>
                    <th className="py-3 px-4">Latency</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isLoading ? (
                    <tr>
                      <td colSpan={7} className="py-10 text-center text-slate-400">
                        <Loader2 size={20} className="animate-spin text-emerald-600 mx-auto mb-2" />
                        <span>Loading AI audit log…</span>
                      </td>
                    </tr>
                  ) : !usage?.recentRequests || usage.recentRequests.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-400">
                        No AI requests recorded yet. Try the interactive sandboxes above!
                      </td>
                    </tr>
                  ) : (
                    usage.recentRequests.map((req) => (
                      <tr key={req.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-4 font-mono font-semibold text-slate-800">
                          {req.type}
                        </td>
                        <td className="py-3 px-4 text-slate-600">{req.provider}</td>
                        <td className="py-3 px-4">
                          <p className="font-medium text-slate-800">{req.user?.firstName} {req.user?.lastName}</p>
                          <p className="text-2xs text-slate-400">{req.user?.email}</p>
                        </td>
                        <td className="py-3 px-4 font-mono">{req.totalTokens ?? '—'}</td>
                        <td className="py-3 px-4 text-slate-500">{req.durationMs}ms</td>
                        <td className="py-3 px-4">
                          <Badge status={req.success ? 'ACTIVE' : 'FAILED'} />
                        </td>
                        <td className="py-3 px-4 text-slate-400 whitespace-nowrap">
                          {new Date(req.createdAt).toLocaleTimeString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ── TAB 2: LISTING DRAFTER SANDBOX ─────────────────── */}
      {activeTab === 'drafter' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div>
              <h3 className="font-bold text-sm text-slate-900">AI Listing Drafter</h3>
              <p className="text-xs text-slate-500">
                Type natural language text in English, Amharic, or mixed. The AI extracts specs, suggests prices, translates, and organizes tags.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Seller's Raw Description
              </label>
              <textarea
                rows={5}
                value={draftPrompt}
                onChange={(e) => setDraftPrompt(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="flex items-center gap-3">
              <label className="text-xs font-semibold text-slate-700">Language:</label>
              <select
                value={draftLang}
                onChange={(e: any) => setDraftLang(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium"
              >
                <option value="en">English</option>
                <option value="am">Amharic (አማርኛ)</option>
                <option value="mixed">Mixed</option>
              </select>

              <button
                onClick={() => draftMutation.mutate()}
                disabled={draftMutation.isPending}
                className="ml-auto px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center gap-2 shadow-xs disabled:opacity-50"
              >
                {draftMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
                <span>Generate Listing Draft</span>
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs overflow-y-auto max-h-[500px]">
            <h4 className="font-bold text-sm text-slate-900 mb-3">Structured Output</h4>
            {!draftResult ? (
              <div className="py-16 text-center text-slate-400 text-xs">
                Click "Generate Listing Draft" to test the AI engine.
              </div>
            ) : (
              <div className="space-y-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                  <p className="text-slate-400 font-semibold uppercase text-2xs">English Title</p>
                  <p className="font-bold text-slate-800">{draftResult.title?.en}</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                  <p className="text-slate-400 font-semibold uppercase text-2xs">Amharic Title</p>
                  <p className="font-bold text-slate-800">{draftResult.title?.am}</p>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <p className="text-slate-400 font-semibold uppercase text-2xs">Category</p>
                    <p className="font-bold text-emerald-700">{draftResult.suggestedCategory?.name}</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl">
                    <p className="text-slate-400 font-semibold uppercase text-2xs">Condition</p>
                    <p className="font-bold text-slate-800">{draftResult.condition?.value}</p>
                  </div>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                  <p className="text-slate-400 font-semibold uppercase text-2xs">Tags</p>
                  <div className="flex flex-wrap gap-1">
                    {draftResult.tags?.map((t: string, i: number) => (
                      <span key={i} className="px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700 text-2xs">
                        #{t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── TAB 3: BUYER ASSISTANT SANDBOX ─────────────────── */}
      {activeTab === 'buyer' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div>
              <h3 className="font-bold text-sm text-slate-900">AI Buyer Search & Matcher</h3>
              <p className="text-xs text-slate-500">
                Natural-language product search. Parses intent, searches real PostgreSQL listings, and ranks matches by relevance.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Buyer Search Prompt
              </label>
              <input
                type="text"
                value={buyerQuery}
                onChange={(e) => setBuyerQuery(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <button
              onClick={() => buyerMutation.mutate()}
              disabled={buyerMutation.isPending}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center gap-2 shadow-xs disabled:opacity-50"
            >
              {buyerMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
              <span>Search & Rank Listings</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs overflow-y-auto max-h-[500px]">
            <h4 className="font-bold text-sm text-slate-900 mb-3">AI Matched Listings</h4>
            {!buyerResult ? (
              <div className="py-16 text-center text-slate-400 text-xs">
                Enter a search query and click "Search & Rank Listings".
              </div>
            ) : (
              <div className="space-y-3">
                <div className="p-3 bg-emerald-50 border border-emerald-100 rounded-xl text-xs text-emerald-800">
                  {buyerResult.summary}
                </div>

                {buyerResult.listings?.map((l: any, i: number) => (
                  <div key={i} className="p-3 border border-slate-200 rounded-xl flex items-center justify-between text-xs">
                    <div>
                      <p className="font-bold text-slate-900">{l.title}</p>
                      <p className="text-2xs text-slate-500">{l.explanation}</p>
                      <p className="text-emerald-600 font-bold mt-1">
                        {Number(l.price).toLocaleString()} {l.currency}
                      </p>
                    </div>
                    {l.relevanceScore && (
                      <span className="px-2 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-bold text-2xs">
                        {Math.round(l.relevanceScore * 100)}% Match
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── TAB 4: MODERATION SCANNER ───────────────────────── */}
      {activeTab === 'moderation' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
            <div>
              <h3 className="font-bold text-sm text-slate-900">AI Content Policy Scanner</h3>
              <p className="text-xs text-slate-500">
                Pre-screens listing drafts against Ethiopian marketplace prohibited items policies.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Title</label>
              <input
                type="text"
                value={modTitle}
                onChange={(e) => setModTitle(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
              <textarea
                rows={3}
                value={modDesc}
                onChange={(e) => setModDesc(e.target.value)}
                className="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                <input
                  type="text"
                  value={modCategory}
                  onChange={(e) => setModCategory(e.target.value)}
                  className="w-full p-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Price (ETB)</label>
                <input
                  type="number"
                  value={modPrice}
                  onChange={(e) => setModPrice(e.target.value)}
                  className="w-full p-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>
            </div>

            <button
              onClick={() => modMutation.mutate()}
              disabled={modMutation.isPending}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center gap-2 shadow-xs disabled:opacity-50"
            >
              {modMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : <ShieldCheck size={14} />}
              <span>Scan Content Compliance</span>
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <h4 className="font-bold text-sm text-slate-900 mb-3">Policy Audit Result</h4>
            {!modResult ? (
              <div className="py-16 text-center text-slate-400 text-xs">
                Click "Scan Content Compliance" to test policy validation.
              </div>
            ) : (
              <div className="space-y-4 text-xs">
                <div
                  className={`p-4 rounded-xl border flex items-center gap-3 ${
                    modResult.isProblematic
                      ? 'bg-rose-50 border-rose-200 text-rose-800'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  }`}
                >
                  {modResult.isProblematic ? <AlertTriangle size={20} /> : <CheckCircle2 size={20} />}
                  <div>
                    <p className="font-bold">{modResult.summary}</p>
                    <p className="text-2xs opacity-80 uppercase tracking-wider font-semibold">
                      Risk Level: {modResult.riskLevel}
                    </p>
                  </div>
                </div>

                {modResult.flags && modResult.flags.length > 0 && (
                  <div className="space-y-2">
                    <p className="font-semibold text-slate-700">Flagged Issues:</p>
                    {modResult.flags.map((f: any, i: number) => (
                      <div key={i} className="p-2.5 rounded-lg bg-rose-50 border border-rose-100 text-rose-700">
                        <span className="font-bold">{f.type}: </span>
                        <span>{f.explanation}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
