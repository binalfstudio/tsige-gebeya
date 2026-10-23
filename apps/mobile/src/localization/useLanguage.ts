import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { setPersistedLanguage, isAppLanguage, type AppLanguage } from './index'

/** Read and change the active language, persisting the choice. */
export function useLanguage() {
  const { i18n } = useTranslation()

  const setLanguage = useCallback(async (lang: AppLanguage) => {
    await setPersistedLanguage(lang)
  }, [])

  const language: AppLanguage = isAppLanguage(i18n.language) ? i18n.language : 'en'

  return { language, setLanguage }
}
