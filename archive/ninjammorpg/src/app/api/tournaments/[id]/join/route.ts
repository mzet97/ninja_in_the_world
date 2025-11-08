import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = await createClient()
    
    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Get character info
    const { data: character } = await supabase
      .from('personagens')
      .select('id, nivel, vilarejo')
      .eq('usuario_id', user.id)
      .single()

    if (!character) {
      return NextResponse.json(
        { error: 'Character not found' },
        { status: 404 }
      )
    }

    const tournamentId = params.id

    // Get tournament details
    const { data: tournament, error: tournamentError } = await supabase
      .from('torneios')
      .select('*')
      .eq('id', tournamentId)
      .single()

    if (tournamentError || !tournament) {
      return NextResponse.json(
        { error: 'Tournament not found' },
        { status: 404 }
      )
    }

    // Check if tournament is in registration phase
    if (tournament.status !== 'registration') {
      return NextResponse.json(
        { error: 'Tournament is not open for registration' },
        { status: 400 }
      )
    }

    // Check level requirements
    if (character.nivel < tournament.requisitos.nivel_minimo ||
        character.nivel > tournament.requisitos.nivel_maximo) {
      return NextResponse.json(
        { error: 'Character level does not meet requirements' },
        { status: 400 }
      )
    }

    // Check village requirements
    if (tournament.requisitos.vilarejo && 
        tournament.requisitos.vilarejo !== character.vilarejo) {
      return NextResponse.json(
        { error: 'Character village does not meet requirements' },
        { status: 400 }
      )
    }

    // Check if already registered
    const { data: existingRegistration } = await supabase
      .from('participantes_torneio')
      .select('id')
      .eq('torneio_id', tournamentId)
      .eq('personagem_id', character.id)
      .single()

    if (existingRegistration) {
      return NextResponse.json(
        { error: 'Already registered for this tournament' },
        { status: 400 }
      )
    }

    // Check if tournament is full
    const { data: participantCount } = await supabase
      .from('participantes_torneio')
      .select('id', { count: 'exact' })
      .eq('torneio_id', tournamentId)

    if (participantCount && participantCount.length >= tournament.participantes_max) {
      return NextResponse.json(
        { error: 'Tournament is full' },
        { status: 400 }
      )
    }

    // Register for tournament
    const { error: registrationError } = await supabase
      .from('participantes_torneio')
      .insert({
        torneio_id: tournamentId,
        personagem_id: character.id,
        vitorias: 0,
        derrotas: 0,
        empates: 0,
        pontuacao: 0,
        colocacao: 0
      })

    if (registrationError) {
      console.error('Error registering for tournament:', registrationError)
      return NextResponse.json(
        { error: 'Failed to register for tournament' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      message: 'Successfully registered for tournament',
      tournamentId
    })

  } catch (error) {
    console.error('Error joining tournament:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}