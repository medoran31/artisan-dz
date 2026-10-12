import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const key = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()

/**
 * Si les variables d'environnement ne sont pas renseignees, l'application
 * bascule automatiquement en "mode demo" (donnees locales dans le navigateur).
 */
export const isSupabaseEnabled = Boolean(url && key)

export const supabase = isSupabaseEnabled
  ? createClient(url, key, {
      // La session ne sert qu'à l'administrateur (espace d'admin) : on la garde
      // dans le navigateur pour ne pas redemander le mot de passe à chaque visite.
      auth: { persistSession: true, autoRefreshToken: true },
    })
  : null
