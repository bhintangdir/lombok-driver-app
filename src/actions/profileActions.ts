"use server"

import { createClient } from "@/utils/supabase/server"

export interface UserProfile {
  id: string
  full_name: string
  phone_number: string | null
  avatar_url: string | null
  nik: string | null
  birth_date: string | null
  gender: string | null
  address: string | null
  email?: string
}

/**
 * Fetch the profile of the currently logged-in user.
 * Queries public.profiles based on auth.uid() using the cookie client.
 */
export async function dbGetCurrentUserProfile(): Promise<UserProfile | null> {
  try {
    const supabase = await createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      console.warn("No active user session found:", authError)
      return null
    }

    // Query profiles table
    const { data, error } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single()

    if (error) {
      // If the profile doesn't exist yet, create a default one
      if (error.code === "PGRST116") {
        const defaultProfile = {
          id: user.id,
          full_name: user.user_metadata?.full_name || user.user_metadata?.name || "Pengguna Baru",
          phone_number: user.phone || null,
          avatar_url: user.user_metadata?.avatar_url || null,
          nik: null,
          birth_date: null,
          gender: null,
          address: null,
        }

        const { data: newProfile, error: insertError } = await supabase
          .from("profiles")
          .insert([defaultProfile])
          .select()
          .single()

        if (insertError) {
          console.error("Failed to insert default profile:", insertError)
          return { ...defaultProfile, email: user.email }
        }

        return { ...(newProfile as UserProfile), email: user.email }
      }
      throw error
    }

    return { ...(data as UserProfile), email: user.email }
  } catch (e) {
    console.error("Error inside dbGetCurrentUserProfile:", e)
    return null
  }
}

/**
 * Update the profile of the currently logged-in user.
 */
export async function dbUpdateCurrentUserProfile(profile: Partial<UserProfile>): Promise<UserProfile> {
  const supabase = await createClient()
  const { data: { user }, error: authError } = await supabase.auth.getUser()

  if (authError || !user) {
    throw new Error("Sesi tidak valid. Silakan login kembali.")
  }

  const cleanProfile = {
    full_name: profile.full_name || "Pengguna Baru",
    phone_number: profile.phone_number || null,
    avatar_url: profile.avatar_url || null,
    nik: profile.nik || null,
    birth_date: profile.birth_date || null,
    gender: profile.gender || null,
    address: profile.address || null,
    updated_at: new Date().toISOString()
  }

  const { data, error } = await supabase
    .from("profiles")
    .update(cleanProfile)
    .eq("id", user.id)
    .select()
    .single()

  if (error) {
    console.error("Failed to update profile:", error)
    throw error
  }

  return { ...(data as UserProfile), email: user.email }
}
