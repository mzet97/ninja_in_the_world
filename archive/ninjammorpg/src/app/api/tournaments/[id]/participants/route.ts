import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(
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

    const tournamentId = params.id

    // Get tournament participants with character info
    const { data: participants, error } = await supabase
      .from('participantes_torneio')
      .select(`
        *,
        personagens!inner(
          nome,
          vilarejo,
          nivel
        )
      `)
      .eq('torneio_id', tournamentId)
      .order('colocacao', { ascending: true })
      .order('pontuacao', { ascending: false })

    if (error) {
      console.error('Error fetching participants:', error)
      return NextResponse.json(
        { error: 'Failed to fetch participants' },
        { status: 500 }
      )
    }

    // Format participants data
    const formattedParticipants = participants.map(participant => ({
      id: participant.id,
      personagem_id: participant.personagem_id,
      nome_personagem: participant.personagens.nome,
      vilarejo: participant.personagens.vilarejo,
      nivel: participant.personagens.nivel,
      vitorias: participant.vitorias,
      derrotas: participant.derrotas,
      empates: participant.empates,
      pontuacao: participant.pontuacao,
      colocacao: participant.colocacao
    }))

    return NextResponse.json({
      participants: formattedParticipants
    })

  } catch (error) {
    console.error('Error in participants API:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}