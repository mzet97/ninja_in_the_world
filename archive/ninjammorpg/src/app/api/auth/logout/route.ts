import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'
import type { Database } from '@/types/database.types'

function problem(status: number, title: string, detail?: string, instance?: string, headers?: Record<string, string>) {
  return NextResponse.json(
    {
      type: 'about:blank',
      title,
      status,
      detail,
      instance,
    },
    { status, headers }
  )
}

export async function POST(request: NextRequest) {
  const requestId = request.headers.get('x-request-id') || crypto.randomUUID()

  try {
    const cookieStore = await cookies()
    const supabase = createServerClient<Database>(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          get(name: string) {
            return cookieStore.get(name)?.value
          },
          set(name: string, value: string, options) {
            cookieStore.set(name, value, options)
          },
          remove(name: string) {
            cookieStore.delete(name)
          },
        },
      }
    )

    const { error } = await supabase.auth.signOut()
    if (error) {
      return problem(500, 'Falha ao sair', error.message, undefined, { 'X-Request-Id': requestId })
    }

    return NextResponse.json({ success: true }, { status: 200, headers: { 'X-Request-Id': requestId } })
  } catch (err: any) {
    console.error('Erro no logout:', err)
    return problem(500, 'Erro interno do servidor', 'Falha ao processar logout', undefined, { 'X-Request-Id': requestId })
  }
}