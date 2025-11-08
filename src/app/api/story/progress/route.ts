import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase-server';

// Avançar capítulo da história para o personagem
export async function POST(request: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { chapterId } = await request.json();
    if (!chapterId) return NextResponse.json({ success: false, error: 'chapterId is required' }, { status: 400 });

    const { data: character } = await supabase
      .from('characters')
      .select('id')
      .eq('user_id', user.id)
      .single();
    if (!character) return NextResponse.json({ success: false, error: 'Character not found' }, { status: 404 });

    // Registrar progresso: sem tabela dedicada, usar quest_reward_logs para demo ou criar tabela story_progress
    const { error } = await supabase
      .from('quest_reward_logs')
      .insert({ user_id: user.id, character_id: character.id, reward_type: 'unlock', amount: 0, metadata: { chapter_unlocked: chapterId } });
    if (error) return NextResponse.json({ success: false, error: error.message }, { status: 500 });

    return NextResponse.json({ success: true, data: { chapterId } });
  } catch (err) {
    console.error('Erro em story/progress:', err);
    return NextResponse.json({ success: false, error: 'Internal Server Error' }, { status: 500 });
  }
}

// Obter capítulos disponíveis (mock: todos capítulos 1..10)
export async function GET() {
  const chapters = Array.from({ length: 10 }, (_, i) => ({ id: `chapter-${i+1}`, title: `Capítulo ${i+1}` }));
  return NextResponse.json({ success: true, data: chapters });
}