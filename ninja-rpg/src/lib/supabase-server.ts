import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';

// Server-side Supabase client bound to Next.js route handler cookies (RLS-aware)
export function createClient() {
  return createRouteHandlerClient({ cookies: async () => cookies() });
}

// Alias used by some API routes
export const createSupabaseServerClient = createClient;