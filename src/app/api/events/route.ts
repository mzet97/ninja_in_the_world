import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase-server';

// Listar eventos ativos
export async function GET() {
  // Mock: eventos ativos
  const events = [
    { id: 'event-1', nome: 'Festival da Vila', recompensa: { ryo: 100, exp: 50 }, ativa: true },
    { id: 'event-2', nome: 'Caça ao Tesouro', recompensa: { ryo: 200, exp: 100 }, ativa: true },
  ];
  return NextResponse.json({ success: true, data: events });
}

// Participar de evento
export async function POST(request: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    const { eventId } = await request.json();
    if (!eventId) return NextResponse.json({ success: false, error: 'eventId is required' }, { status: 400 });

    const { data: character } = await supabase
      .from('characters')
      .select('id, ryo, experience')
      .eq('user_id', user.id)
      .single();
    if (!character) return NextResponse.json({ success: false, error: 'Character not found' }, { status: 404 });

    // Mock recompensa
    const reward = eventId === 'event-2' ? { ryo: 200, exp: 100 } : { ryo: 100, exp: 50 };

    await supabase
      .from('characters')
      .update({ ryo: (character.ryo ?? 0) + reward.ryo, experience: (character.experience ?? 0) + reward.exp })
      .eq('id', character.id);

    // Log de recompensa para auditoria/observabilidade
    await supabase
      .from('quest_reward_logs')
      .insert({ user_id: user.id, character_id: character.id, reward_type: 'currency', amount: reward.ryo, metadata: { source: 'event', eventId } });

    return NextResponse.json({ success: true, data: { eventId, reward } });
  } catch (err) {
    console.error('Erro em events POST:', err);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}