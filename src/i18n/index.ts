import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import LanguageDetector from 'i18next-browser-languagedetector'

export const SUPPORTED_LANGUAGES = [
  { code: 'en', labelKey: 'languages.en', short: 'EN' },
  { code: 'tr', labelKey: 'languages.tr', short: 'TR' },
  { code: 'es', labelKey: 'languages.es', short: 'ES' },
] as const

export type LanguageCode = (typeof SUPPORTED_LANGUAGES)[number]['code']

const localeLoaders: Record<LanguageCode, () => Promise<{ default: Record<string, unknown> }>> = {
  en: () => import('./locales/en.json'),
  tr: () => import('./locales/tr.json'),
  es: () => import('./locales/es.json'),
}

const loadedLanguages = new Set<LanguageCode>()

export function normalizeLanguageCode(language?: string | null): LanguageCode | null {
  if (!language) return null
  const code = language.split('-')[0]?.toLowerCase()
  return SUPPORTED_LANGUAGES.some((l) => l.code === code) ? (code as LanguageCode) : null
}

export async function loadLanguage(code: LanguageCode): Promise<void> {
  if (loadedLanguages.has(code)) return
  const mod = await localeLoaders[code]()
  i18n.addResourceBundle(code, 'translation', mod.default, true, true)
  loadedLanguages.add(code)
}

export async function changeAppLanguage(code: LanguageCode): Promise<void> {
  await loadLanguage(code)
  await i18n.changeLanguage(code)
}

export async function initI18n(): Promise<void> {
  await i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
      partialBundledLanguages: true,
      resources: {},
      fallbackLng: 'en',
      supportedLngs: SUPPORTED_LANGUAGES.map((l) => l.code),
      detection: {
        order: ['localStorage', 'navigator'],
        caches: ['localStorage'],
        lookupLocalStorage: 'washcarts-lang',
      },
      interpolation: {
        escapeValue: false,
      },
    })

  const detected =
    normalizeLanguageCode(i18n.resolvedLanguage || i18n.language) ??
    normalizeLanguageCode(navigator.language) ??
    'en'

  await loadLanguage('en')
  if (detected !== 'en') {
    await loadLanguage(detected)
  }
  await i18n.changeLanguage(detected)
}

/* sync the app language with the signed-in user's preference (call when auth is wired) */
export function syncLanguageFromUser(user?: { language?: string | null } | null): void {
  const code = normalizeLanguageCode(user?.language)
  if (!code) return

  const current = normalizeLanguageCode(i18n.resolvedLanguage || i18n.language)
  if (current === code) return

  void changeAppLanguage(code)
}

export default i18n
