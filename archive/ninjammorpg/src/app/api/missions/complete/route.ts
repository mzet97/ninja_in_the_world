import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

interface CompleteMissionRequest {
  missionInstanceId: string
  choice?: string // For final branching decisions
}

interface MissionCompleteResult {
  success: boolean
  message: string
  experienceGained: number
  coinsGained: number
  itemsGained: any[]
  newRank?: string
  storyOutcome?: string
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient()
    
    // Get authenticated user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body: CompleteMissionRequest = await request.json()
    const { missionInstanceId, choice } = body

    if (!missionInstanceId) {
      return NextResponse.json({ error: 'Missing mission instance ID' }, { status: 400 })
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

    // Get mission instance with mission details
    const { data: missionInstance, error: instanceError } = await supabase
      .from('missoes_personagem')
      .select(`
        *,
        missoes!inner(*)
      `)
      .eq('id', missionInstanceId)
      .eq('personagem_id', character.id)
      .single()

    if (instanceError || !missionInstance) {
      return NextResponse.json({ error: 'Mission instance not found' }, { status: 404 })
    }

    if (missionInstance.status !== 'active') {
      return NextResponse.json({ error: 'Mission is not active' }, { status: 400 })
    }

    const mission = missionInstance.missoes

    // Calculate completion rewards based on difficulty and choices
    let experienceGained = mission.recompensa_experiencia
    let coinsGained = mission.recompensa_moedas
    let storyOutcome = 'Mission completed successfully!'

    // Apply branching story outcomes
    if (choice) {
      switch (choice) {
        case 'diplomatic':
          storyOutcome = 'Through skillful diplomacy, you resolved the conflict peacefully.'
          experienceGained = Math.floor(experienceGained * 1.2) // Bonus XP for diplomatic solutions
          break
        case 'aggressive':
          storyOutcome = 'You chose the path of strength and overcame all obstacles through combat.'
          coinsGained = Math.floor(coinsGained * 1.3) // Bonus coins for aggressive approach
          break
        case 'stealth':
          storyOutcome = 'Using stealth and cunning, you completed the mission without being detected.'
          experienceGained = Math.floor(experienceGained * 1.1)
          coinsGained = Math.floor(coinsGained * 1.1)
          break
        default:
          storyOutcome = `Your choice to ${choice} shaped the outcome of this mission.`
          break
      }
    }

    // Update mission instance status
    const { error: updateError } = await supabase
      .from('missoes_personagem')
      .update({
        status: 'completed',
        data_conclusao: new Date().toISOString(),
        progresso: 100,
        escolha_ramificacao: choice || missionInstance.escolha_ramificacao
      })
      .eq('id', missionInstanceId)

    if (updateError) {
      console.error('Mission completion update error:', updateError)
      return NextResponse.json({ error: 'Failed to complete mission' }, { status: 500 })
    }

    // Update character stats
    const { error: characterUpdateError } = await supabase
      .from('personagens')
      .update({
        experiencia: character.experiencia + experienceGained,
        moedas: character.moedas + coinsGained
      })
      .eq('id', character.id)

    if (characterUpdateError) {
      console.error('Character update error:', characterUpdateError)
      return NextResponse.json({ error: 'Failed to update character rewards' }, { status: 500 })
    }

    // Check for rank promotion
    let newRank = null
    const newTotalExp = character.experiencia + experienceGained
    
    if (character.nivel < 10 && newTotalExp >= 1000) {
      newRank = 'Genin'
    } else if (character.nivel < 20 && newTotalExp >= 5000) {
      newRank = 'Chunin'
    } else if (character.nivel < 30 && newTotalExp >= 15000) {
      newRank = 'Jonin'
    }

    if (newRank) {
      await supabase
        .from('personagens')
        .update({ titulo: newRank })
        .eq('id', character.id)
    }

    const result: MissionCompleteResult = {
      success: true,
      message: `Mission "${mission.titulo}" completed successfully!`,
      experienceGained,
      coinsGained,
      itemsGained: mission.recompensa_items || [],
      newRank,
      storyOutcome
    }

    // Create completion notification
    await supabase.from('notificacoes').insert({
      usuario_id: userData.id,
      titulo: 'Mission Completed',
      mensagem: `You completed "${mission.titulo}" and gained ${experienceGained} XP and ${coinsGained} coins!`,
      tipo: 'missao',
      lido: false
    })

    return NextResponse.json(result)

  } catch (error) {
    console.error('Mission completion error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}