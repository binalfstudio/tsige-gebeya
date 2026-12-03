import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'

export interface Address {
  id: string
  label: string
  recipientName: string
  phone: string
  addressLine1: string | null
  addressLine2?: string | null
  streetAddress?: string | null
  city: string | null
  region: string | null
  country: string
  isDefault: boolean
}

export interface CreateAddressInput {
  label: string
  recipientName: string
  phone: string
  addressLine1: string
  addressLine2?: string
  city: string
  region: string
  country?: string
  isDefault?: boolean
}

export const addressKeys = {
  all:  ['web-addresses'] as const,
  list: ['web-addresses', 'list'] as const,
}

export function useAddresses() {
  return useQuery({
    queryKey: addressKeys.list,
    queryFn: async () => {
      const { data } = await api.get<{ data: Address[] }>('/users/me/addresses')
      return data.data
    },
  })
}

export function useCreateAddress() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async (input: CreateAddressInput) => {
      const { data } = await api.post<{ data: Address }>('/users/me/addresses', input)
      return data.data
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: addressKeys.all }),
  })
}
