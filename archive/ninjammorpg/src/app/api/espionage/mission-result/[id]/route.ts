import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export interface MissionResultResponse {
  success: boolean
  missao: {
    id: string
    tipo: string
    status: string
    objetivo: string
    chance_sucesso: number
    chance_descoberta: number
    tempo_execucao_horas: number
    custo_ouro: number
    iniciada_em: string
    concluida_em?: string
    resultado_final?: {
      sucesso: boolean
      descoberto: boolean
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
  }
  agente: {
    id: string
    codinome: string
    nivel: number
    especialidade: string
    status: string
  }
  acoes_executadas: Array<{
    tipo: string
    parametros: any
    resultado: any
    executada_em: string
  }>
  infracoes_geradas: Array<{
    id: string
    tipo: string
    descricao: string
    gravidade: string
    data_ocorrencia: string
  }>
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = createClient()
    
    // Get authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const missionId = params.id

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

    // Get the mission with full details
    const { data: mission, error: missionError } = await supabase
      .from('operacoes_espionagem')
      .select(`
        *,
        agente:agentes_secretos!agente_id(*)
      `)
      .eq('id', missionId)
      .single()

    if (missionError || !mission) {
      return NextResponse.json({ error: 'Mission not found' }, { status: 404 })
    }

    // Verify the mission belongs to the character's agent
    if (mission.agente.personagem_id !== character.id) {
      return NextResponse.json({ error: 'Mission does not belong to your agent' }, { status: 403 })
    }

    // Get actions executed during the mission
    const detalhes = mission.detalhes_operacao || {}
    const acoes_executadas = detalhes.ultima_acao ? [detalhes.ultima_acao] : []
    
    // If there are more actions in the details, add them
    if (detalhes.acoes && Array.isArray(detalhes.acoes)) {
      acoes_executadas.push(...detalhes.acoes)
    }

    // Get diplomatic infractions related to this mission
    const { data: infractions, error: infractionsError } = await supabase
      .from('infracoes_diplomaticas')
      .select(`
        *,
        agressor_dominio:dominios!agressor_dominio_id(nome),
        vitima_dominio:dominios!vitima_dominio_id(nome)
      `)
      .eq('operacao_espionagem_id', missionId)
      .order('data_ocorrencia', { ascending: true })

    if (infractionsError) {
      console.error('Infractions fetch error:', infractionsError)
    }

    // Build the response
    const response: MissionResultResponse = {
      success: true,
      missao: {
        id: mission.id,
        tipo: mission.tipo,
        status: mission.status,
        objetivo: mission.objetivo,
        chance_sucesso: mission.chance_sucesso,
        chance_descoberta: mission.chance_descoberta,
        tempo_execucao_horas: mission.tempo_execucao_horas,
        custo_ouro: mission.custo_ouro,
        iniciada_em: mission.iniciada_em,
        concluida_em: mission.concluida_em,
        resultado_final: detalhes.resultado_final || undefined
      },
      agente: {
        id: mission.agente.id,
        codinome: mission.agente.codinome,
        nivel: mission.agente.nivel,
        especialidade: mission.agente.especialidade,
        status: mission.agente.status
      },
      acoes_executadas: acoes_executadas.map(acao => ({
        tipo: acao.tipo || 'unknown',
        parametros: acao.parametros || {},
        resultado: acao.resultado || {},
        executada_em: acao.executada_em || mission.iniciada_em
      })),
      infracoes_geradas: (infractions || []).map(infracao => ({
        id: infracao.id,
        tipo: infracao.tipo_infracao,
        descricao: infracao.descricao,
        gravidade: infracao.gravidade,
        data_ocorrencia: infracao.data_ocorrencia
      }))
    }

    return NextResponse.json(response)

  } catch (error) {
    console.error('Mission result error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}