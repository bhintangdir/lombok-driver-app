import { createServerClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'

/**
 * Validasi lingkungan server untuk mencegah kebocoran Service Role Key ke Client-side.
 */
function ensureServer() {
  if (typeof window !== 'undefined') {
    throw new Error('Security Error: Administrative Supabase operations can only be executed on the server side!')
  }
}

/**
 * 1. createAdminClient (SSR Version)
 * Membuat Supabase client dengan Service Role Key yang terintegrasi dengan Cookies Next.js.
 * Sangat cocok untuk Server Actions, Route Handlers, dan Server Components yang memerlukan manipulasi session/auth
 * dengan hak akses administratif penuh (melewati RLS).
 */
export async function createAdminClient() {
  ensureServer()

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl) {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL is not defined in environment variables')
  }

  if (!serviceRoleKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is not defined in environment variables')
  }

  const cookieStore = await cookies()

  return createServerClient(
    supabaseUrl,
    serviceRoleKey,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch (error) {
            // Diabaikan jika dipanggil dari Server Component / static rendering
          }
        },
      },
    }
  )
}

/**
 * 2. getSupabaseAdmin (Direct Node.js Version)
 * Membuat Supabase client administratif mandiri menggunakan @supabase/supabase-js.
 * Mengabaikan cookies dan sangat optimal untuk penulisan database langsung, background cron jobs, 
 * API Routes mandiri, atau fungsi backend yang tidak bergantung pada context session HTTP cookies.
 */
export function getSupabaseAdmin() {
  ensureServer()

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl) {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL is not defined in environment variables')
  }

  if (!serviceRoleKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY is not defined in environment variables')
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  })
}
