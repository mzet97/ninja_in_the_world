import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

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

export async function GET(request: NextRequest) {
  const requestId = request.headers.get('x-request-id') || crypto.randomUUID()

  try {
    const supabase = createClient()

    const { data: dominios, error } = await supabase
      .from('dominios')
      .select('id, nome, bonus_atributos, tipo')
      .order('nome')

    if (error) {
      return problem(500, 'Falha ao buscar vilarejos', error.message, undefined, { 'X-Request-Id': requestId })
    }

    // Mapear dominios para o formato esperado pelo frontend
    const villages = (dominios || []).map(dominio => ({
      id: dominio.id,
      nome: dominio.nome,
      descricao: `Domínio ${dominio.tipo} com bônus em ${Object.keys(dominio.bonus_atributos || {}).join(', ')}`,
      elemento: (dominio.bonus_atributos as any)?.elemento || 'fogo'
    }))

    return NextResponse.json(villages, { status: 200, headers: { 'X-Request-Id': requestId } })
  } catch (err: any) {
    console.error('Erro ao obter vilarejos:', err)
    return problem(500, 'Erro interno do servidor', 'Falha ao processar solicitação de vilarejos', undefined, { 'X-Request-Id': requestId })
  }
}