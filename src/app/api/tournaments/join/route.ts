import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase-server';

interface JoinTournamentRequest {
  tournamentId: string;
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body: JoinTournamentRequest = await request.json();
    const { tournamentId } = body;
    if (!tournamentId) {
      return NextResponse.json({ success: false, error: 'tournamentId is required' }, { status: 400 });
    }

    const { data: character } = await supabase
      .from('characters')
      .select('id, level')
      .eq('user_id', user.id)
      .single();
    if (!character) {
      return NextResponse.json({ success: false, error: 'Character not found' }, { status: 404 });
    }

    const { data: tournament } = await supabase
      .from('tournaments')
      .select('id, status, participantes_atual, participantes_max, nivel_minimo, nivel_maximo')
      .eq('id', tournamentId)
      .single();
    if (!tournament) {
      return NextResponse.json({ success: false, error: 'Tournament not found' }, { status: 404 });
    }

    if (tournament.status !== 'aberto') {
      return NextResponse.json({ success: false, error: 'Tournament not open for registration' }, { status: 400 });
    }
    if (tournament.participantes_atual >= tournament.participantes_max) {
      return NextResponse.json({ success: false, error: 'Tournament is full' }, { status: 400 });
    }
    const level = typeof character.level === 'number' ? character.level : Number(character.level) || 1;
    if (level < tournament.nivel_minimo || level > tournament.nivel_maximo) {
      return NextResponse.json({ success: false, error: 'Character level not eligible' }, { status: 400 });
    }

    // Upsert participant
    const { data: existing } = await supabase
      .from('tournament_participants')
      .select('id')
      .eq('torneio_id', tournamentId)
      .eq('personagem_id', character.id)
      .single();
    if (existing) {
      return NextResponse.json({ success: true, data: { alreadyJoined: true } });
    }

    const { error: insertErr } = await supabase
      .from('tournament_participants')
      .insert({ torneio_id: tournamentId, personagem_id: character.id, pontos: 0, vitorias: 0, derrotas: 0 });
    if (insertErr) {
      return NextResponse.json({ success: false, error: insertErr.message }, { status: 500 });
    }

    // Increment count (best done with trigger; for now, naive update)
    await supabase
      .from('tournaments')
      .update({ participantes_atual: tournament.participantes_atual + 1 })
      .eq('id', tournamentId);

    return NextResponse.json({ success: true, data: { joined: true } });
  } catch (err) {
    console.error('Erro em tournaments/join:', err);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}