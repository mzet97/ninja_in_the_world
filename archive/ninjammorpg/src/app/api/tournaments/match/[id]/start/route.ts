import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(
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

    const matchId = params.id
    
    // Get user character
    const { data: userData, error: userError } = await supabase
      .from('usuarios')
      .select('*, personagens!inner(*)')
      .eq('id', user.id)
      .single()

    if (userError || !userData?.personagens?.[0]) {
      return NextResponse.json({ error: 'Character not found' }, { status: 404 })
    }

    const character = userData.personagens[0]

    // Get match details
    const { data: match, error: matchError } = await supabase
      .from('partidas_torneio')
      .select(`
        *,
        torneio:torneios(*),
        participante1:participantes_torneio!participante1_id(*, personagem:personagens(*)),
        participante2:participantes_torneio!participante2_id(*, personagem:personagens(*))
      `)
      .eq('id', matchId)
      .single()

    if (matchError || !match) {
      return NextResponse.json({ error: 'Match not found' }, { status: 404 })
    }

    // Verify user is a participant in this match
    const isParticipant = 
      match.participante1?.personagem?.id === character.id ||
      match.participante2?.personagem?.id === character.id

    if (!isParticipant) {
      return NextResponse.json({ error: 'Not authorized to start this match' }, { status: 403 })
    }

    // Check if match can be started
    if (match.status !== 'aguardando') {
      return NextResponse.json({ error: 'Match cannot be started' }, { status: 400 })
    }

    // Update match status to ongoing
    const { error: updateError } = await supabase
      .from('partidas_torneio')
      .update({ 
        status: 'em_andamento',
        data_inicio: new Date().toISOString()
      })
      .eq('id', matchId)

    if (updateError) {
      return NextResponse.json({ error: 'Failed to start match' }, { status: 500 })
    }

    // Create combat session for the tournament match
    const combatSession = {
      matchId,
      tournamentId: match.torneio.id,
      participant1: match.participante1,
      participant2: match.participante2,
      status: 'active',
      startedAt: new Date().toISOString()
    }

    // Store combat session in cache or database for the combat system to use
    await supabase.from('sessoes_combate').insert({
      personagem1_id: match.participante1.personagem.id,
      personagem2_id: match.participante2.personagem.id,
      tipo: 'torneio',
      referencia_id: matchId,
      status: 'ativo',
      dados_combate: combatSession
    })

    return NextResponse.json({
      success: true,
      message: 'Tournament match started successfully',
      combatSession,
      redirectUrl: `/combat?tournament_match=${matchId}`
    })

  } catch (error) {
    console.error('Start tournament match error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}