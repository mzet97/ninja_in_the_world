import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export interface StartMissionRequest {
  agente_id: string
  tipo_missao: 'infiltracao' | 'sabotagem' | 'contrainteligencia' | 'diplomacia_sombria'
  alvo_dominio_id?: string
  recursos_investidos: {
    ouro: number
    equipamentos: string[]
  }
}

export interface StartMissionResponse {
  success: boolean
  missao_id: string
  status: string
  chance_sucesso: number
  tempo_execucao_horas: number
  message: string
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
    const body: StartMissionRequest = await request.json()
    
    // Validate required fields
    if (!body.agente_id || !body.tipo_missao || !body.recursos_investidos) {
      return NextResponse.json({ 
        error: 'Missing required fields: agente_id, tipo_missao, recursos_investidos' 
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

    // Verify the agent belongs to the character
    const { data: agent, error: agentError } = await supabase
      .from('agentes_secretos')
      .select('*')
      .eq('id', body.agente_id)
      .eq('personagem_id', character.id)
      .single()

    if (agentError || !agent) {
      return NextResponse.json({ error: 'Agent not found or does not belong to character' }, { status: 404 })
    }

    // Check if agent is available (not on another mission)
    const { data: activeMissions, error: activeError } = await supabase
      .from('operacoes_espionagem')
      .select('id')
      .eq('agente_id', body.agente_id)
      .in('status', ['planejamento', 'em_execucao'])

    if (activeError) {
      console.error('Active missions check error:', activeError)
      return NextResponse.json({ error: 'Failed to check agent availability' }, { status: 500 })
    }

    if (activeMissions && activeMissions.length > 0) {
      return NextResponse.json({ 
        error: 'Agent is already assigned to an active mission' 
      }, { status: 400 })
    }

    // Check if character has enough gold
    const { data: wallet, error: walletError } = await supabase
      .from('carteiras_jogador')
      .select('quantidade')
      .eq('personagem_id', character.id)
      .eq('tipo_moeda', 'ouro')
      .single()

    if (walletError || !wallet || wallet.quantidade < body.recursos_investidos.ouro) {
      return NextResponse.json({ 
        error: `Insufficient gold. Required: ${body.recursos_investidos.ouro}, Available: ${wallet?.quantidade || 0}` 
      }, { status: 400 })
    }

    // Deduct gold from character
    const { error: updateWalletError } = await supabase
      .from('carteiras_jogador')
      .update({ quantidade: wallet.quantidade - body.recursos_investidos.ouro })
      .eq('personagem_id', character.id)
      .eq('tipo_moeda', 'ouro')

    if (updateWalletError) {
      console.error('Wallet update error:', updateWalletError)
      return NextResponse.json({ error: 'Failed to deduct mission cost' }, { status: 500 })
    }

    // Calculate mission parameters based on type and resources
    let tempo_execucao = 2
    let chance_sucesso = 50.0
    
    switch (body.tipo_missao) {
      case 'infiltracao':
        tempo_execucao = 3
        chance_sucesso = 60.0
        break
      case 'sabotagem':
        tempo_execucao = 4
        chance_sucesso = 45.0
        break
      case 'contrainteligencia':
        tempo_execucao = 2
        chance_sucesso = 70.0
        break
      case 'diplomacia_sombria':
        tempo_execucao = 6
        chance_sucesso = 35.0
        break
    }

    // Apply resource bonuses
    const resourceBonus = Math.min(body.recursos_investidos.ouro / 100, 20) // Max 20% bonus
    chance_sucesso += resourceBonus
    
    // Apply agent bonuses
    if (agent.especialidade === body.tipo_missao) {
      chance_sucesso += 15.0
    }
    
    // Bonus for agent level (1% per level)
    chance_sucesso += agent.nivel
    
    // Ensure chance is within bounds
    chance_sucesso = Math.max(5, Math.min(95, chance_sucesso))

    // Create the espionage mission
    const { data: mission, error: missionError } = await supabase
      .from('operacoes_espionagem')
      .insert({
        agente_id: body.agente_id,
        tipo: body.tipo_missao,
        alvo_dominio_id: body.alvo_dominio_id,
        nivel_risco: 'medio', // Default risk level
        status: 'planejamento',
        objetivo: `Missão de ${body.tipo_missao} com investimento de ${body.recursos_investidos.ouro} ouro`,
        detalhes_operacao: {
          recursos_investidos: body.recursos_investidos,
          equipamentos: body.recursos_investidos.equipamentos
        },
        tempo_execucao_horas: tempo_execucao,
        custo_ouro: body.recursos_investidos.ouro,
        chance_sucesso: chance_sucesso,
        chance_descoberta: 15.0,
        iniciada_em: new Date().toISOString()
      })
      .select()
      .single()

    if (missionError) {
      console.error('Mission creation error:', missionError)
      // Refund gold if mission creation failed
      await supabase
        .from('carteiras_jogador')
        .update({ quantidade: wallet.quantidade })
        .eq('personagem_id', character.id)
        .eq('tipo_moeda', 'ouro')
      
      return NextResponse.json({ error: 'Failed to create espionage mission' }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      missao_id: mission.id,
      status: mission.status,
      chance_sucesso: mission.chance_sucesso,
      tempo_execucao_horas: mission.tempo_execucao_horas,
      message: `Espionage mission "${body.tipo_missao}" started successfully. Agent ${agent.codinome} will execute the mission in ${tempo_execucao} hours.`
    })

  } catch (error) {
    console.error('Start mission error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}