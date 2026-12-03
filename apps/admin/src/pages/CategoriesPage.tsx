import React, { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  fetchAdminCategories,
  createAdminCategory,
  AdminCategoryItem,
} from '../api/admin.api'
import { Modal } from '../components/ui/Modal'
import {
  Plus,
  Loader2,
  Folder,
  Layers,
} from 'lucide-react'

export const CategoriesPage: React.FC = () => {
  const queryClient = useQueryClient()
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [name, setName] = useState('')
  const [nameAm, setNameAm] = useState('')
  const [slug, setSlug] = useState('')
  const [description, setDescription] = useState('')
  const [parentId, setParentId] = useState('')

  const { data: categories, isLoading } = useQuery({
    queryKey: ['admin-categories'],
    queryFn: fetchAdminCategories,
  })

  const createMutation = useMutation({
    mutationFn: createAdminCategory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-categories'] })
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] })
      setIsModalOpen(false)
      setName('')
      setNameAm('')
      setSlug('')
      setDescription('')
      setParentId('')
    },
  })

  const handleNameChange = (val: string) => {
    setName(val)
    setSlug(
      val
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
    )
  }

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !slug.trim()) return
    createMutation.mutate({
      name: name.trim(),
      nameAm: nameAm.trim() || undefined,
      slug: slug.trim(),
      description: description.trim() || undefined,
      parentId: parentId || undefined,
    })
  }

  // Root categories only
  const rootCategories = categories?.filter((c) => !c.parentId) ?? []

  return (
    <div className="space-y-6">
      {/* ── Top Bar ─────────────────────────────────────────── */}
      <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h3 className="font-bold text-base text-slate-900">
            Marketplace Categories & Taxonomy
          </h3>
          <p className="text-xs text-slate-500">
            Structure the multi-level category catalog for buyers and sellers
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs flex items-center gap-2 transition-colors shadow-xs"
        >
          <Plus size={16} />
          <span>Add New Category</span>
        </button>
      </div>

      {/* ── Category Tree Grid ───────────────────────────────── */}
      {isLoading ? (
        <div className="py-16 text-center text-slate-400">
          <Loader2 size={24} className="animate-spin text-emerald-600 mx-auto mb-2" />
          <span className="text-xs">Loading categories hierarchy…</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {rootCategories.map((root: AdminCategoryItem) => (
            <div
              key={root.id}
              className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
                      <Folder size={20} />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-900 leading-tight">
                        {root.name}
                      </h4>
                      {root.nameAm && (
                        <p className="text-2xs text-emerald-600 font-medium">{root.nameAm}</p>
                      )}
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-2xs font-bold bg-slate-100 text-slate-600">
                    {root._count?.listings ?? 0} items
                  </span>
                </div>

                {root.description && (
                  <p className="text-xs text-slate-500 mt-3 line-clamp-2">{root.description}</p>
                )}

                {/* Subcategories list */}
                <div className="mt-4 pt-3 border-t border-slate-100 space-y-1.5">
                  <p className="text-2xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                    <Layers size={11} />
                    <span>Subcategories ({root.children?.length ?? 0})</span>
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {root.children && root.children.length > 0 ? (
                      root.children.map((sub) => (
                        <span
                          key={sub.id}
                          className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-200/80 text-slate-700 text-2xs font-medium flex items-center gap-1"
                        >
                          <span>{sub.name}</span>
                          <span className="text-slate-400 font-bold">({sub._count?.listings ?? 0})</span>
                        </span>
                      ))
                    ) : (
                      <span className="text-2xs text-slate-400 italic">No subcategories</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-2xs text-slate-400 font-mono">
                <span>slug: /{root.slug}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Add Category Modal ───────────────────────────────── */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Create New Category"
      >
        <form onSubmit={handleCreate} className="space-y-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Category Name (English) *
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Solar & Renewable Energy"
              value={name}
              onChange={(e) => handleNameChange(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Category Name (Amharic)
            </label>
            <input
              type="text"
              placeholder="e.g. የፀሐይ ኃይል"
              value={nameAm}
              onChange={(e) => setNameAm(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Slug *</label>
            <input
              type="text"
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-slate-600 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Parent Category (Optional)
            </label>
            <select
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="">None (Top-Level Root Category)</option>
              {rootCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">Description</label>
            <textarea
              rows={2}
              placeholder="Brief summary of items in this category"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 rounded-xl border border-slate-300 font-semibold text-slate-600 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={createMutation.isPending}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold flex items-center gap-1.5 disabled:opacity-50"
            >
              {createMutation.isPending ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Creating…</span>
                </>
              ) : (
                <span>Create Category</span>
              )}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
