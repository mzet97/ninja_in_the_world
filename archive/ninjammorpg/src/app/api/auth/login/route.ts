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

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json()
    const requestId = request.headers.get('x-request-id') || crypto.randomUUID()

    if (!email || !password) {
      return problem(400, 'Dados inválidos', 'Email e senha são obrigatórios', undefined, { 'X-Request-Id': requestId })
    }

    const supabase = createClient()

    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (authError || !authData?.user) {
      return problem(401, 'Credenciais inválidas', 'Email ou senha incorretos', undefined, { 'X-Request-Id': requestId })
    }

    const userId = authData.user.id

    const { data: userData, error: userError } = await supabase
      .from('usuarios')
      .select(`
        *,
        personagens (
          *,
          espiritos_primordiais (id, nome, tipo, nivel_poder, fragmentos_totais),
          transformacoes_ativas (id, nome, tipo, multiplicador_poder, duracao_turnos)
        )
      `)
      .eq('id', userId)
      .single()

    if (userError || !userData) {
      return problem(500, 'Erro ao buscar dados do usuário', 'Falha ao carregar perfil/ personagem', undefined, { 'X-Request-Id': requestId })
    }

    const { data: walletData } = await supabase
      .from('carteiras_jogador')
      .select('*')
      .eq('usuario_id', userId)
      .single()

    const response = {
      user: {
        id: userData.id,
        email: userData.email,
        nome: userData.nome,
        nivel: userData.nivel,
        experiencia: userData.experiencia,
        avatar_url: userData.avatar_url,
        moedas: walletData
          ? { ouro: walletData.ouro, prata: walletData.prata, bronze: walletData.bronze }
          : { ouro: 0, prata: 0, bronze: 0 },
        created_at: userData.created_at,
        updated_at: userData.updated_at,
      },
      character: userData.personagens?.[0]
        ? {
            id: userData.personagens[0].id,
            usuario_id: userData.personagens[0].usuario_id,
            nome: userData.personagens[0].nome,
            nivel: userData.personagens[0].nivel,
            experiencia: userData.personagens[0].experiencia,
            saude_atual: userData.personagens[0].saude_atual,
            saude_maxima: userData.personagens[0].saude_maxima,
            chakra_atual: userData.personagens[0].chakra_atual,
            chakra_maximo: userData.personagens[0].chakra_maximo,
            atributos: userData.personagens[0].atributos,
            vilarejo: userData.personagens[0].vilarejo,
            titulo: userData.personagens[0].titulo,
            transformacao_ativa: userData.personagens[0].transformacoes_ativas?.[0],
            created_at: userData.personagens[0].created_at,
            updated_at: userData.personagens[0].updated_at,
          }
        : null,
      session: {
        access_token: authData.session.access_token,
        refresh_token: authData.session.refresh_token,
        expires_in: authData.session.expires_in,
        expires_at: authData.session.expires_at,
      },
    }

    return NextResponse.json(response, { status: 200, headers: { 'X-Request-Id': requestId } })
  } catch (error) {
    const requestId = request.headers.get('x-request-id') || crypto.randomUUID()
    console.error('Erro no login:', error)
    return problem(500, 'Erro interno do servidor', 'Falha ao processar login', undefined, { 'X-Request-Id': requestId })
  }
}