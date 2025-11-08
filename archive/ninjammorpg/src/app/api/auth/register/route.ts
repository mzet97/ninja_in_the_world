import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { supabaseAdmin } from '@/lib/supabase-server'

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
    const { email, password, nome, characterName, vilarejo } = await request.json()

    // Validações básicas
    if (!email || !password || !nome || !characterName || !vilarejo) {
      return problem(400, 'Dados inválidos', 'Todos os campos são obrigatórios', undefined, { 'X-Request-Id': requestId })
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return problem(400, 'Email inválido', 'Formato de email não é válido', undefined, { 'X-Request-Id': requestId })
    }

    if (password.length < 8) {
      return problem(400, 'Senha fraca', 'Senha deve ter no mínimo 8 caracteres', undefined, { 'X-Request-Id': requestId })
    }

    const vilarejosValidos = ['fogo', 'agua', 'terra', 'ar', 'raio']
    if (!vilarejosValidos.includes(vilarejo)) {
      return problem(400, 'Vilarejo inválido', 'Selecione um vilarejo válido', undefined, { 'X-Request-Id': requestId })
    }

    const supabase = createClient()

    // Cria usuário no Auth e garante cookie/sessão via helper do servidor
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email,
      password,
    })

    if (authError) {
      return problem(400, 'Falha ao registrar', authError.message, undefined, { 'X-Request-Id': requestId })
    }

    if (!authData.user) {
      return problem(500, 'Erro ao criar usuário', 'Usuário não retornado pelo provedor', undefined, { 'X-Request-Id': requestId })
    }

    const userId = authData.user.id

    // Criar registro na tabela usuarios (mantém esquema atual do projeto)
    const now = new Date().toISOString()
    const { error: userError } = await supabase
      .from('usuarios')
      .insert({
        id: userId,
        email,
        nome,
        nivel: 1,
        experiencia: 0,
        created_at: now,
        updated_at: now,
      })

    if (userError) {
      // Limpeza administrativa em caso de falha
      await supabaseAdmin.auth.admin.deleteUser(userId)
      return problem(500, 'Erro ao criar perfil', 'Falha ao criar registro em usuarios', undefined, { 'X-Request-Id': requestId })
    }

    // Criar carteira do jogador (mantém colunas usadas no restante do app)
    const { error: walletError } = await supabase
      .from('carteiras_jogador')
      .insert({
        usuario_id: userId,
        ouro: 0,
        prata: 100,
        bronze: 1000,
        created_at: now,
        updated_at: now,
      })

    if (walletError) {
      // Apenas loga; não é crítico para o fluxo principal
      console.error('Erro ao criar carteira:', walletError)
    }

    // Atributos iniciais com bônus por vilarejo
    const atributosIniciais = {
      forca: 10,
      agilidade: 10,
      inteligencia: 10,
      vitalidade: 10,
      chakra: 10,
    } as Record<string, number>

    switch (vilarejo) {
      case 'fogo':
        atributosIniciais.forca += 2
        break
      case 'agua':
        atributosIniciais.agilidade += 2
        break
      case 'terra':
        atributosIniciais.vitalidade += 2
        break
      case 'ar':
        atributosIniciais.agilidade += 2
        break
      case 'raio':
        atributosIniciais.chakra += 2
        break
    }

    // Criar personagem inicial
    const { data: characterData, error: characterError } = await supabase
      .from('personagens')
      .insert({
        usuario_id: userId,
        nome: characterName,
        nivel: 1,
        experiencia: 0,
        saude_atual: 100,
        saude_maxima: 100,
        chakra_atual: 50,
        chakra_maximo: 50,
        atributos: atributosIniciais,
        vilarejo,
        created_at: now,
        updated_at: now,
      })
      .select()
      .single()

    if (characterError) {
      // Rollback simples e cleanup admin
      await supabase.from('usuarios').delete().eq('id', userId)
      await supabase.from('carteiras_jogador').delete().eq('usuario_id', userId)
      await supabaseAdmin.auth.admin.deleteUser(userId)
      return problem(500, 'Erro ao criar personagem', 'Falha ao criar registro em personagens', undefined, { 'X-Request-Id': requestId })
    }

    // Monta resposta de sucesso
    const response = {
      user: {
        id: userId,
        email,
        nome,
        nivel: 1,
        experiencia: 0,
        avatar_url: null,
        moedas: { ouro: 0, prata: 100, bronze: 1000 },
        created_at: now,
        updated_at: now,
      },
      character: {
        id: characterData.id,
        usuario_id: userId,
        nome: characterName,
        nivel: 1,
        experiencia: 0,
        saude_atual: 100,
        saude_maxima: 100,
        chakra_atual: 50,
        chakra_maximo: 50,
        atributos: atributosIniciais,
        vilarejo,
        titulo: null,
        transformacao_ativa: null,
        created_at: now,
        updated_at: now,
      },
      session: {
        access_token: authData.session?.access_token || '',
        refresh_token: authData.session?.refresh_token || '',
        expires_in: authData.session?.expires_in || 3600,
        expires_at: authData.session?.expires_at || Date.now() + 3600000,
      },
    }

    return NextResponse.json(response, { status: 201, headers: { 'X-Request-Id': requestId } })
  } catch (error) {
    console.error('Erro no registro:', error)
    return problem(500, 'Erro interno do servidor', 'Falha ao processar registro', undefined, { 'X-Request-Id': requestId })
  }
}