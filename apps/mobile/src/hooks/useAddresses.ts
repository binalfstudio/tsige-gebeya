// =============================================================
// useAddresses — Address CRUD hooks
// Covers: list, create, update, delete, set-default
// =============================================================

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '@/lib/api'

export interface Address {
  id:           string
  label:        string
  recipientName:string
  phone:        string
  addressLine1: string
  addressLine2?: string | null
  city:         string
  region:       string
  country:      string
  isDefault:    boolean
}

export type CreateAddressInput = Omit<Address, 'id' | 'isDefault'>
export type UpdateAddressInput = Partial<CreateAddressInput> & { id: string }

export const addressKeys = {
  all:  ['addresses'] as const,
  list: ['addresses', 'list'] as const,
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

export function useUpdateAddress() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, ...rest }: UpdateAddressInput) => {
      const { data } = await api.patch<{ data: Address }>(`/users/me/addresses/${id}`, rest)
      return data.data
    },
    onSuccess: () => void qc.invalidateQueries({ queryKey: addressKeys.all }),
  })
}

export function useDeleteAddress() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.delete(`/users/me/addresses/${id}`),
    onSuccess: () => void qc.invalidateQueries({ queryKey: addressKeys.all }),
  })
}

export function useSetDefaultAddress() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.patch(`/users/me/addresses/${id}/default`, {}),
    onSuccess: () => void qc.invalidateQueries({ queryKey: addressKeys.all }),
  })
}
