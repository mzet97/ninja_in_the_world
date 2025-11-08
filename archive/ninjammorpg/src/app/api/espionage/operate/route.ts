import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export interface EspionageOperationRequest {
  agente_id: string
  tipo: 'infiltracao' | 'sabotagem' | 'contrainteligencia' | 'diplomacia_sombria'
  alvo_dominio_id?: string
  alvo_personagem_id?: string
  nivel_risco: 'baixo' | 'medio' | 'alto' | 'extremo'
  objetivo: string
  detalhes_operacao?: Record<string, any>
}

export interface EspionageOperationResponse {
  success: boolean
  operation_id: string
  status: string
  chance_sucesso: number
  chance_descoberta: number
  tempo_execucao_horas: number
  custo_ouro: number
  message: string
  resultado?: {
    sucesso: boolean
    descoberto: boolean
    recompensas?: any[]
    penalidades?: any[]
    infracao_criada?: boolean
  }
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
    const body: EspionageOperationRequest = await request.json()
    
    // Validate required fields
    if (!body.agente_id || !body.tipo || !body.nivel_risco || !body.objetivo) {
      return NextResponse.json({ 
        error: 'Missing required fields: agente_id, tipo, nivel_risco, objetivo' 
      }, { status: 400 })
    }

    if (!body.alvo_dominio_id && !body.alvo_personagem_id) {
      return NextResponse.json({ 
        error: 'Must specify either alvo_dominio_id or alvo_personagem_id' 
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
    const { data: activeOperations, error: activeError } = await supabase
      .from('operacoes_espionagem')
      .select('id')
      .eq('agente_id', body.agente_id)
      .in('status', ['planejamento', 'em_execucao'])

    if (activeError) {
      console.error('Active operations check error:', activeError)
      return NextResponse.json({ error: 'Failed to check agent availability' }, { status: 500 })
    }

    if (activeOperations && activeOperations.length > 0) {
      return NextResponse.json({ 
        error: 'Agent is already assigned to an active operation' 
      }, { status: 400 })
    }

    // Calculate operation costs and chances based on risk level
    let tempo_execucao = 1
    let custo_ouro = 0
    let chance_sucesso = 50.0
    let chance_descoberta = 10.0

    switch (body.nivel_risco) {
      case 'baixo':
        tempo_execucao = 1
        custo_ouro = 100
        chance_sucesso = 70.0
        chance_descoberta = 5.0
        break
      case 'medio':
        tempo_execucao = 2
        custo_ouro = 250
        chance_sucesso = 50.0
        chance_descoberta = 15.0
        break
      case 'alto':
        tempo_execucao = 4
        custo_ouro = 500
        chance_sucesso = 30.0
        chance_descoberta = 30.0
        break
      case 'extremo':
        tempo_execucao = 8
        custo_ouro = 1000
        chance_sucesso = 15.0
        chance_descoberta = 50.0
        break
    }

    // Apply agent bonuses
    if (agent.especialidade === body.tipo) {
      chance_sucesso += 15.0
      chance_descoberta -= 5.0
    }
    
    // Bonus for agent level (1% per level)
    chance_sucesso += agent.nivel
    
    // Ensure chances are within bounds
    chance_sucesso = Math.max(5, Math.min(95, chance_sucesso))
    chance_descoberta = Math.max(1, Math.min(90, chance_descoberta))

    // Check if character has enough gold
    const { data: wallet, error: walletError } = await supabase
      .from('carteiras_jogador')
      .select('quantidade')
      .eq('personagem_id', character.id)
      .eq('tipo_moeda', 'ouro')
      .single()

    if (walletError || !wallet || wallet.quantidade < custo_ouro) {
      return NextResponse.json({ 
        error: `Insufficient gold. Required: ${custo_ouro}, Available: ${wallet?.quantidade || 0}` 
      }, { status: 400 })
    }

    // Deduct gold from character
    const { error: updateWalletError } = await supabase
      .from('carteiras_jogador')
      .update({ quantidade: wallet.quantidade - custo_ouro })
      .eq('personagem_id', character.id)
      .eq('tipo_moeda', 'ouro')

    if (updateWalletError) {
      console.error('Wallet update error:', updateWalletError)
      return NextResponse.json({ error: 'Failed to deduct operation cost' }, { status: 500 })
    }

    // Create the espionage operation
    const { data: operation, error: operationError } = await supabase
      .from('operacoes_espionagem')
      .insert({
        agente_id: body.agente_id,
        tipo: body.tipo,
        alvo_dominio_id: body.alvo_dominio_id,
        alvo_personagem_id: body.alvo_personagem_id,
        nivel_risco: body.nivel_risco,
        status: 'planejamento',
        objetivo: body.objetivo,
        detalhes_operacao: body.detalhes_operacao || {},
        tempo_execucao_horas: tempo_execucao,
        custo_ouro: custo_ouro,
        chance_sucesso: chance_sucesso,
        chance_descoberta: chance_descoberta,
        iniciada_em: new Date().toISOString()
      })
      .select()
      .single()

    if (operationError) {
      console.error('Operation creation error:', operationError)
      // Refund gold if operation creation failed
      await supabase
        .from('carteiras_jogador')
        .update({ quantidade: wallet.quantidade })
        .eq('personagem_id', character.id)
        .eq('tipo_moeda', 'ouro')
      return NextResponse.json({ error: 'Failed to create espionage operation' }, { status: 500 })
    }

    // Simulate operation execution (in a real system, this would be handled by a background job)
    setTimeout(async () => {
      try {
        await executeEspionageOperation(operation.id, supabase)
      } catch (error) {
        console.error('Background operation execution error:', error)
      }
    }, tempo_execucao * 1000 * 60) // Convert hours to minutes for demo purposes

    return NextResponse.json({
      success: true,
      operation_id: operation.id,
      status: operation.status,
      chance_sucesso: chance_sucesso,
      chance_descoberta: chance_descoberta,
      tempo_execucao_horas: tempo_execucao,
      custo_ouro: custo_ouro,
      message: `Espionage operation "${body.tipo}" initiated successfully. Agent ${agent.codinome} will execute the mission in ${tempo_execucao} hours.`
    })

  } catch (error) {
    console.error('Espionage operation error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// Background function to execute espionage operation
async function executeEspionageOperation(operationId: string, supabase: any) {
  try {
    // Get operation details
    const { data: operation, error: opError } = await supabase
      .from('operacoes_espionagem')
      .select(`
        *,
        agente:agentes_secretos!agente_id(*)
      `)
      .eq('id', operationId)
      .single()

    if (opError || !operation) {
      throw new Error('Operation not found')
    }

    // Update operation status to executing
    await supabase
      .from('operacoes_espionagem')
      .update({ status: 'em_execucao' })
      .eq('id', operationId)

    // Calculate operation outcome
    const success = Math.random() * 100 < operation.chance_sucesso
    const discovered = Math.random() * 100 < operation.chance_descoberta

    let resultado_final = {
      sucesso: success,
      descoberto: discovered,
      recompensas: [],
      penalidades: []
    }

    if (success) {
      // Generate rewards based on operation type and risk level
      let recompensa_ouro = 0
      let recompensa_experiencia = 0

      switch (operation.nivel_risco) {
        case 'baixo':
          recompensa_ouro = Math.floor(Math.random() * 200) + 100
          recompensa_experiencia = Math.floor(Math.random() * 50) + 25
          break
        case 'medio':
          recompensa_ouro = Math.floor(Math.random() * 500) + 250
          recompensa_experiencia = Math.floor(Math.random() * 100) + 50
          break
        case 'alto':
          recompensa_ouro = Math.floor(Math.random() * 1000) + 500
          recompensa_experiencia = Math.floor(Math.random() * 200) + 100
          break
        case 'extremo':
          recompensa_ouro = Math.floor(Math.random() * 2000) + 1000
          recompensa_experiencia = Math.floor(Math.random() * 400) + 200
          break
      }

      resultado_final.recompensas = [
        { tipo: 'ouro', quantidade: recompensa_ouro },
        { tipo: 'experiencia', quantidade: recompensa_experiencia }
      ]

      // Apply rewards to character
      if (recompensa_ouro > 0) {
        await supabase.rpc('adicionar_moedas', {
          p_personagem_id: operation.agente.personagem_id,
          p_tipo_moeda: 'ouro',
          p_quantidade: recompensa_ouro
        })
      }
    }

    if (discovered) {
      // Create diplomatic infraction
      const infraction = {
        operacao_espionagem_id: operationId,
        agressor_dominio_id: operation.agente.personagem.vila_id,
        vitima_dominio_id: operation.alvo_dominio_id,
        agressor_personagem_id: operation.agente.personagem_id,
        vitima_personagem_id: operation.alvo_personagem_id,
        tipo_infracao: operation.tipo,
        descricao: `Operação de espionagem ${operation.tipo} descoberta`,
        provas_coletadas: { operacao_id: operationId, tipo: operation.tipo },
        penalidade_aplicada: 'advertencia',
        data_ocorrencia: new Date().toISOString()
      }

      const { data: createdInfraction, error: infractionError } = await supabase
        .from('infracoes_diplomaticas')
        .insert(infraction)
        .select()
        .single()

      if (!infractionError && createdInfraction) {
        resultado_final.penalidades.push({
          tipo: 'infracao_diplomatica',
          infracao_id: createdInfraction.id
        })
      }
    }

    // Update operation with final result
    const finalStatus = success ? 'sucesso' : (discovered ? 'descoberta' : 'falha')
    
    await supabase
      .from('operacoes_espionagem')
      .update({
        status: finalStatus,
        resultado_final: resultado_final,
        concluida_em: new Date().toISOString()
      })
      .eq('id', operationId)

    // Create intelligence report for successful operations
    if (success) {
      const report = {
        operacao_id: operationId,
        agente_id: operation.agente_id,
        titulo: `Relatório de ${operation.tipo} - ${new Date().toLocaleDateString()}`,
        conteudo: `Operação de ${operation.tipo} ${discovered ? 'parcialmente bem-sucedida' : 'bem-sucedida'}. ${operation.objetivo}`,
        classificacao: discovered ? 'restrito' : 'secreto',
        validade_dias: 7,
        dados_coletados: resultado_final,
        criado_em: new Date().toISOString(),
        expira_em: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
      }

      await supabase.from('relatorios_inteligencia').insert(report)
    }

  } catch (error) {
    console.error('Espionage operation execution error:', error)
    // Update operation status to failed
    await supabase
      .from('operacoes_espionagem')
      .update({
        status: 'falha',
        concluida_em: new Date().toISOString()
      })
      .eq('id', operationId)
  }
}