import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Heart } from 'lucide-react'
import { useFavorites, useToggleFavorite } from '@/hooks/useFavorites'
import { ListingCard } from '@/components/listing/ListingCard'
import { ListingCardSkeleton } from '@/components/ui/Spinner'
import { EmptyState } from '@/components/ui/EmptyState'
import { Pagination } from '@/components/ui/Pagination'

export function FavoritesPage() {
  const { t }     = useTranslation()
  const [page, setPage] = useState(1)
  const { data, isLoading } = useFavorites(page)
  const { removeMutation }  = useToggleFavorite()

  return (
    <div className="container py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
        <Heart size={22} className="text-red-500" />
        {t('nav.favorites')}
      </h1>

      {isLoading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => <ListingCardSkeleton key={i} />)}
        </div>
      ) : !data || data.data.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="No saved listings"
          description="Tap the heart icon on any listing to save it here"
        />
      ) : (
        <>
          <p className="text-sm text-gray-500 mb-4">{data.pagination.total} saved listings</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {data.data.map((fav) => (
              <ListingCard
                key={fav.id}
                listing={fav.listing}
                isFavorited
                onFavorite={() => removeMutation.mutate(fav.listing.id)}
              />
            ))}
          </div>
          <div className="mt-8">
            <Pagination page={page} totalPages={data.pagination.totalPages} onPageChange={setPage} />
          </div>
        </>
      )}
    </div>
  )
}
