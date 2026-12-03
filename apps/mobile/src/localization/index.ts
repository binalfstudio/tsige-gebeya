// =============================================================
// Localization — i18n setup (English + Amharic)
// Import this module once (in main.tsx) to initialize i18next.
// Language preference is persisted locally so it survives restarts.
// =============================================================

import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import AsyncStorage from '@react-native-async-storage/async-storage'

import en from './en.json'
import am from './am.json'

export type AppLanguage = 'en' | 'am'

const LANGUAGE_STORAGE_KEY = 'em_language'

void i18n.use(initReactI18next).init({
  compatibilityJSON: 'v3',
  resources: {
    en: { translation: en },
    am: { translation: am },
  },
  lng: 'en',
  fallbackLng: 'en',
  interpolation: { escapeValue: false },
})

export function isAppLanguage(value: unknown): value is AppLanguage {
  return value === 'en' || value === 'am'
}

/** Restore the persisted language on app start. */
export async function loadPersistedLanguage(): Promise<void> {
  try {
    const saved = await AsyncStorage.getItem(LANGUAGE_STORAGE_KEY)
    if (isAppLanguage(saved) && saved !== i18n.language) {
      await i18n.changeLanguage(saved)
    }
  } catch {
    // Storage unavailable — fall back to the default language.
  }
}

/** Persist and apply a language. */
export async function setPersistedLanguage(lang: AppLanguage): Promise<void> {
  await i18n.changeLanguage(lang)
  try {
    await AsyncStorage.setItem(LANGUAGE_STORAGE_KEY, lang)
  } catch {
    // Preference will still apply for the current session.
  }
}

export default i18n
