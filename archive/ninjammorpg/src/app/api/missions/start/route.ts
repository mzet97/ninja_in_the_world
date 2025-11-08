import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

interface StartMissionRequest {
  missionId: string
  choice?: string // For branching narratives
}

interface MissionStartResult {
  success: boolean
  missionInstanceId: string
  message: string
  initialObjective: string
  branchingChoices?: string[]
  timeLimit?: number
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient()
    
    // Get authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body: StartMissionRequest = await request.json()
    const { missionId, choice } = body

    if (!missionId) {
      return NextResponse.json({ error: 'Missing mission ID' }, { status: 400 })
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

    // Get mission details
    const { data: mission, error: missionError } = await supabase
      .from('missoes')
      .select('*')
      .eq('id', missionId)
      .single()

    if (missionError || !mission) {
      return NextResponse.json({ error: 'Mission not found' }, { status: 404 })
    }

    // Check if character meets requirements
    if (character.nivel < mission.requisitos_nivel) {
      return NextResponse.json({ error: 'Character level too low' }, { status: 400 })
    }

    if (mission.requisitos_vila && mission.requisitos_vila !== character.vila_id) {
      return NextResponse.json({ error: 'Wrong village affiliation' }, { status: 400 })
    }

    // Check if character already has an active mission
    const { data: existingMission, error: existingError } = await supabase
      .from('missoes_personagem')
      .select('*')
      .eq('personagem_id', character.id)
      .eq('status', 'active')
      .single()

    if (existingMission && !existingError) {
      return NextResponse.json({ error: 'Already on a mission' }, { status: 400 })
    }

    // Create mission instance
    const missionInstance = {
      personagem_id: character.id,
      missao_id: missionId,
      status: 'active',
      progresso: 0,
      escolha_ramificacao: choice || null,
      data_inicio: new Date().toISOString(),
      data_limite: mission.duracao_estimada ? 
        new Date(Date.now() + mission.duracao_estimada * 60 * 60 * 1000).toISOString() : null,
      objetivo_atual: mission.descricao,
      recompensas_recebidas: false
    }

    const { data: newMissionInstance, error: insertError } = await supabase
      .from('missoes_personagem')
      .insert(missionInstance)
      .select()
      .single()

    if (insertError) {
      console.error('Mission instance creation error:', insertError)
      return NextResponse.json({ error: 'Failed to start mission' }, { status: 500 })
    }

    // Parse branching choices if available
    let branchingChoices: string[] = []
    if (mission.ramificacoes && mission.ramificacoes.length > 0) {
      branchingChoices = mission.ramificacoes
    }

    const result: MissionStartResult = {
      success: true,
      missionInstanceId: newMissionInstance.id,
      message: `Mission "${mission.titulo}" started successfully!`,
      initialObjective: mission.descricao,
      branchingChoices: branchingChoices.length > 0 ? branchingChoices : undefined,
      timeLimit: mission.duracao_estimada
    }

    // Create notification
    await supabase.from('notificacoes').insert({
      usuario_id: userData.id,
      titulo: 'Mission Started',
      mensagem: `You have started the mission "${mission.titulo}". Good luck!`,
      tipo: 'missao',
      lido: false
    })

    return NextResponse.json(result)

  } catch (error) {
    console.error('Mission start error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}