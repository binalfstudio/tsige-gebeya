import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useTranslation } from 'react-i18next'
import { useState } from 'react'
import { Store, AlertCircle } from 'lucide-react'
import { useCreateSellerProfile } from '@/hooks/useSellers'
import { Button } from '@/components/ui/Button'
import { Input, Textarea } from '@/components/ui/Input'
import { getApiError } from '@/lib/api'

const schema = z.object({
  businessName:   z.string().min(2, 'Store name is required').max(100),
  businessNameAm: z.string().max(100).optional(),
  description:    z.string().max(2000).optional(),
  descriptionAm:  z.string().max(2000).optional(),
})
type FormData = z.infer<typeof schema>

export function BecomeSellerPage() {
  const { t }       = useTranslation()
  const navigate    = useNavigate()
  const createMut   = useCreateSellerProfile()
  const [apiError, setApiError] = useState('')

  const { register, handleSubmit, formState: { errors } } = useForm<FormData>({
    resolver: zodResolver(schema),
  })

  async function onSubmit(data: FormData) {
    setApiError('')
    createMut.mutate({
      businessName:   data.businessName,
      businessNameAm: data.businessNameAm || undefined,
      description:    data.description || undefined,
      descriptionAm:  data.descriptionAm || undefined,
    }, {
      onSuccess: () => navigate('/dashboard'),
      onError:   (err) => setApiError(getApiError(err).message),
    })
  }

  return (
    <div className="max-w-lg mx-auto">
      <div className="text-center mb-8">
        <div className="w-16 h-16 bg-brand-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <Store size={28} className="text-brand-600" />
        </div>
        <h1 className="text-2xl font-bold text-gray-900">{t('seller.becomeSeller')}</h1>
        <p className="text-gray-500 text-sm mt-1">Set up your store and start selling</p>
        <p className="text-gray-400 text-xs mt-0.5">ሱቅዎን ይፍጠሩ እና መሸጥ ይጀምሩ</p>
      </div>

      {apiError && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-4 flex gap-2 text-sm text-red-700">
          <AlertCircle size={15} /> {apiError}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-200 p-6">
        <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-4" noValidate>
          <Input
            label={t('seller.storeName') + ' (English)'}
            required
            placeholder="e.g. Abebe Electronics"
            error={errors.businessName?.message}
            {...register('businessName')}
          />
          <Input
            label={t('seller.storeName') + ' (አማርኛ)'}
            placeholder="አበበ ኤሌክትሮኒክስ"
            {...register('businessNameAm')}
          />
          <Textarea
            label={t('seller.storeDescription') + ' (English)'}
            rows={3}
            placeholder="Tell buyers about your store..."
            {...register('description')}
          />
          <Textarea
            label={t('seller.storeDescription') + ' (አማርኛ)'}
            rows={3}
            placeholder="ሱቅዎን ለገዥዎች ያስተዋውቁ..."
            {...register('descriptionAm')}
          />
          <Button type="submit" size="lg" className="w-full" loading={createMut.isPending}>
            Create My Store
          </Button>
        </form>
      </div>
    </div>
  )
}
