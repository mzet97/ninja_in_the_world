import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export interface ExecuteActionRequest {
  missao_id: string
  acao: string
  parametros: {
    tipo_acao?: 'coletar_informacao' | 'sabotar' | 'infiltrar' | 'corromper'
    alvo?: string
    intensidade?: 'baixa' | 'media' | 'alta'
    disfarce?: boolean
    tempo_execucao?: number
  }
}

export interface ExecuteActionResponse {
  success: boolean
  resultado: {
    sucesso: boolean
    descoberto: boolean
    informacao_obtida?: string
    dano_causado?: number
    recompensas?: {
      ouro?: number
      experiencia?: number
      itens?: string[]
    }
    penalidades?: {
      perda_reputacao?: number
      dano_agente?: number
      prisao?: boolean
    }
  }
  proxima_acao_disponivel_em?: string
  mensagem: string
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient()
    
    // Get authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Parse request body
    const body: ExecuteActionRequest = await request.json()
    
    // Validate required fields
    if (!body.missao_id || !body.acao) {
      return NextResponse.json({ 
        error: 'Missing required fields: missao_id, acao' 
      }, { status: 400 })
    }

    // Get user data with character
    const { data: userData, error: userError } = await supabase
      .from('usuarios')
      .select(`
        *,
        personagens!inner(*)
      `)
      .eq('id', user.id)
      .single()

    if (userError || !userData) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    const character = userData.personagens[0]

    // Get the mission and verify it belongs to the character's agent
    const { data: mission, error: missionError } = await supabase
      .from('operacoes_espionagem')
      .select(`
        *,
        agente:agentes_secretos!agente_id(*)
      `)
      .eq('id', body.missao_id)
      .single()

    if (missionError || !mission) {
      return NextResponse.json({ error: 'Mission not found' }, { status: 404 })
    }

    if (mission.agente.personagem_id !== character.id) {
      return NextResponse.json({ error: 'Mission does not belong to your agent' }, { status: 403 })
    }

    // Check if mission is in a valid state for action execution
    if (!['planejamento', 'em_execucao'].includes(mission.status)) {
      return NextResponse.json({ 
        error: 'Mission is not in a valid state for action execution' 
      }, { status: 400 })
    }

    // Calculate action success based on multiple factors
    let chance_sucesso = mission.chance_sucesso
    let chance_descoberta = mission.chance_descoberta
    
    // Apply action-specific modifiers
    if (body.parametros.tipo_acao) {
      switch (body.parametros.tipo_acao) {
        case 'coletar_informacao':
          chance_sucesso += 10
          chance_descoberta -= 5
          break
        case 'sabotar':
          chance_sucesso -= 15
          chance_descoberta += 20
          break
        case 'infiltrar':
          chance_sucesso += 5
          chance_descoberta -= 10
          break
        case 'corromper':
          chance_sucesso += 15
          chance_descoberta += 10
          break
      }
    }

    // Apply intensity modifiers
    if (body.parametros.intensidade) {
      switch (body.parametros.intensidade) {
        case 'baixa':
          chance_sucesso -= 10
          chance_descoberta -= 15
          break
        case 'media':
          // No change
          break
        case 'alta':
          chance_sucesso += 15
          chance_descoberta += 20
          break
      }
    }

    // Apply disguise bonus
    if (body.parametros.disfarce) {
      chance_descoberta -= 10
    }

    // Ensure chances are within bounds
    chance_sucesso = Math.max(5, Math.min(95, chance_sucesso))
    chance_descoberta = Math.max(1, Math.min(90, chance_descoberta))

    // Execute the action (simulate dice roll)
    const sucesso = Math.random() * 100 < chance_sucesso
    const descoberto = Math.random() * 100 < chance_descoberta

    // Generate results based on success/failure
    let resultado: ExecuteActionResponse['resultado'] = {
      sucesso,
      descoberto,
      recompensas: {},
      penalidades: {}
    }

    if (sucesso) {
      // Generate rewards based on action type
      const baseReward = Math.floor(mission.custo_ouro * 0.5)
      
      resultado.recompensas = {
        ouro: baseReward + Math.floor(Math.random() * baseReward),
        experiencia: Math.floor(mission.tempo_execucao_horas * 10),
        itens: []
      }

      // Add specific rewards based on action type
      if (body.parametros.tipo_acao === 'coletar_informacao') {
        resultado.informacao_obtida = 'Informações valiosas sobre o alvo foram coletadas'
        resultado.recompensas.ouro = Math.floor(resultado.recompensas.ouro * 1.2)
      } else if (body.parametros.tipo_acao === 'sabotar') {
        resultado.dano_causado = Math.floor(Math.random() * 50) + 25
        resultado.recompensas.experiencia = Math.floor(resultado.recompensas.experiencia * 1.5)
      }

      // Add random items
      if (Math.random() < 0.3) {
        resultado.recompensas.itens = ['Documento Secreto', 'Mapa de Patrulha', 'Chave Mestra']
      }
    } else {
      // Generate penalties for failure
      resultado.penalidades = {
        perda_reputacao: Math.floor(Math.random() * 10) + 5
      }

      if (descoberto) {
        resultado.penalidades.dano_agente = Math.floor(Math.random() * 20) + 10
        resultado.penalidades.prisao = Math.random() < 0.3
      }
    }

    // Update mission status based on results
    let novo_status = mission.status
    let mensagem = ''

    if (descoberto && sucesso) {
      novo_status = 'sucesso_parcial'
      mensagem = 'Ação executada com sucesso, mas o agente foi descoberto!'
    } else if (descoberto && !sucesso) {
      novo_status = 'falha'
      mensagem = resultado.penalidades.prisao 
        ? 'Ação falhou e o agente foi preso!' 
        : 'Ação falhou e o agente foi descoberto!'
    } else if (sucesso && !descoberto) {
      novo_status = 'em_execucao'
      mensagem = 'Ação executada com sucesso e sem ser descoberto!'
    } else {
      novo_status = 'em_execucao'
      mensagem = 'Ação falhou, mas o agente não foi descoberto.'
    }

    // Update mission in database
    const { error: updateError } = await supabase
      .from('operacoes_espionagem')
      .update({
        status: novo_status,
        chance_sucesso: chance_sucesso,
        chance_descoberta: chance_descoberta,
        detalhes_operacao: {
          ...mission.detalhes_operacao,
          ultima_acao: {
            tipo: body.acao,
            parametros: body.parametros,
            resultado: resultado,
            executada_em: new Date().toISOString()
          }
        }
      })
      .eq('id', body.missao_id)

    if (updateError) {
      console.error('Mission update error:', updateError)
      return NextResponse.json({ error: 'Failed to update mission' }, { status: 500 })
    }

    // Apply rewards/penalties to character
    if (resultado.recompensas?.ouro) {
      await supabase.rpc('adicionar_ouro', {
        p_personagem_id: character.id,
        p_quantidade: resultado.recompensas.ouro
      })
    }

    if (resultado.recompensas?.experiencia) {
      await supabase.rpc('adicionar_experiencia', {
        p_personagem_id: character.id,
        p_quantidade: resultado.recompensas.experiencia
      })
    }

    if (resultado.penalidades?.dano_agente) {
      await supabase
        .from('agentes_secretos')
        .update({ 
          status: resultado.penalidades.prisao ? 'preso' : 'ferido'
        })
        .eq('id', mission.agente_id)
    }

    // Create diplomatic infraction if discovered
    if (descoberto && mission.alvo_dominio_id) {
      await supabase
        .from('infracoes_diplomaticas')
        .insert({
          operacao_espionagem_id: body.missao_id,
          agressor_dominio_id: character.vila_id,
          vitima_dominio_id: mission.alvo_dominio_id,
          agressor_personagem_id: character.id,
          tipo_infracao: 'espionagem_descoberta',
          descricao: `Agente de espionagem descoberto durante ${body.acao}`,
          gravidade: sucesso ? 'media' : 'alta',
          provas_coletadas: {
            tipo_acao: body.acao,
            agente_codinome: mission.agente.codinome,
            resultado: resultado
          }
        })
    }

    return NextResponse.json({
      success: true,
      resultado,
      proxima_acao_disponivel_em: new Date(Date.now() + 3600000).toISOString(), // 1 hour cooldown
      mensagem
    })

  } catch (error) {
    console.error('Execute action error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}