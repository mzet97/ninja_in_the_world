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

    // Get tournament matches organized by round
    const { data: matches, error } = await supabase
      .from('partidas_torneio')
      .select(`
        *,
        participante1:participantes_torneio!partidas_torneio_participante1_id_fkey(
          *,
          personagens!inner(nome, vilarejo, nivel)
        ),
        participante2:participantes_torneio!partidas_torneio_participante2_id_fkey(
          *,
          personagens!inner(nome, vilarejo, nivel)
        ),
        vencedor:participantes_torneio!partidas_torneio_vencedor_id_fkey(
          *,
          personagens!inner(nome, vilarejo, nivel)
        )
      `)
      .eq('torneio_id', tournamentId)
      .order('rodada', { ascending: true })
      .order('id', { ascending: true })

    if (error) {
      console.error('Error fetching brackets:', error)
      return NextResponse.json(
        { error: 'Failed to fetch tournament brackets' },
        { status: 500 }
      )
    }

    // Organize matches by round
    const brackets: any[] = []
    const roundsMap = new Map<number, any[]>()

    matches.forEach(match => {
      const round = match.rodada
      if (!roundsMap.has(round)) {
        roundsMap.set(round, [])
      }
      roundsMap.get(round)!.push({
        id: match.id,
        participante1: match.participante1 ? {
          id: match.participante1.id,
          nome_personagem: match.participante1.personagens.nome,
          vilarejo: match.participante1.personagens.vilarejo,
          nivel: match.participante1.personagens.nivel
        } : null,
        participante2: match.participante2 ? {
          id: match.participante2.id,
          nome_personagem: match.participante2.personagens.nome,
          vilarejo: match.participante2.personagens.vilarejo,
          nivel: match.participante2.personagens.nivel
        } : null,
        vencedor: match.vencedor ? {
          id: match.vencedor.id,
          nome_personagem: match.vencedor.personagens.nome,
          vilarejo: match.vencedor.personagens.vilarejo,
          nivel: match.vencedor.personagens.nivel
        } : null,
        rodada: match.rodada,
        status: match.status
      })
    })

    // Convert map to array
    roundsMap.forEach((matches, round) => {
      brackets.push({
        rodada: round,
        partidas: matches
      })
    })

    return NextResponse.json({
      brackets: brackets.sort((a, b) => a.rodada - b.rodada)
    })

  } catch (error) {
    console.error('Error in brackets API:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}