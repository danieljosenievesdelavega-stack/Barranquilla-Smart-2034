import { createClient } from '@supabase/supabase-js'
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from './config'

// Supabase solo se usa en el navegador para iniciar sesión (Auth).
// Los datos se leen y escriben siempre a través de la API Flask.
export const supabase =
  SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY) : null
