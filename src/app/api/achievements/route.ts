import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase-server';

interface AchievementItem { id: string; nome: string; descricao: string; recompensa: { ryo: number; exp: number } }
interface ClaimRequest { achievementId: string }

const ACHIEVEMENTS: AchievementItem[] = [
  { id: 'achv-first-blood', nome: 'Primeiro Combate', descricao: 'Vença seu primeiro combate.', recompensa: { ryo: 100, exp: 50 } },
  { id: 'achv-quest-begin', nome: 'Primeira Missão', descricao: 'Complete a primeira missão.', recompensa: { ryo: 150, exp: 75 } },
  { id: 'achv-training-10', nome: 'Disciplina 10', descricao: 'Realize 10 treinos.', recompensa: { ryo: 200, exp: 100 } },
];

export async function GET(request: NextRequest) {
  try {
    return NextResponse.json({ success: true, data: ACHIEVEMENTS });
  } catch (err) {
    console.error('Erro listando conquistas:', err);
    return NextResponse.json({
      success: false,
      error: {
        type: '/errors/internal-server-error',
        title: 'Internal Server Error',
        status: 500,
        detail: 'Unexpected error listing achievements',
        instance: request.url,
      }
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  try {
    const body: ClaimRequest = await request.json();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({
        success: false,
        error: { type: '/errors/unauthorized', title: 'Unauthorized', status: 401, detail: 'Auth required', instance: request.url }
      }, { status: 401 });
    }

    if (!body.achievementId) {
      return NextResponse.json({
        success: false,
        error: { type: '/errors/validation-failed', title: 'Validation Failed', status: 400, detail: 'Missing achievementId', instance: request.url }
      }, { status: 400 });
    }

    const achievement = ACHIEVEMENTS.find(a => a.id === body.achievementId);
    if (!achievement) {
      return NextResponse.json({
        success: false,
        error: { type: '/errors/not-found', title: 'Not Found', status: 404, detail: 'Achievement not found', instance: request.url }
      }, { status: 404 });
    }

    // Resolve character
    const { data: character } = await supabase
      .from('characters')
      .select('id, nivel, ryo, experiencia')
      .eq('user_id', user.id)
      .single();
    if (!character) {
      return NextResponse.json({
        success: false,
        error: { type: '/errors/not-found', title: 'Not Found', status: 404, detail: 'Character not found', instance: request.url }
      }, { status: 404 });
    }

    // Idempotência simples: verificar se já foi resgatado
    const { data: alreadyClaimed } = await supabase
      .from('quest_reward_logs')
      .select('id')
      .eq('user_id', user.id)
      .eq('tipo', 'achievement')
      .contains('detalhes', { achievementId: body.achievementId })
      .limit(1);
    if (alreadyClaimed && alreadyClaimed.length > 0) {
      return NextResponse.json({
        success: false,
        error: { type: '/errors/conflict', title: 'Conflict', status: 409, detail: 'Achievement already claimed', instance: request.url }
      }, { status: 409 });
    }

    // Atualiza carteira do personagem (ryo/exp)
    const newRyo = (character.ryo || 0) + achievement.recompensa.ryo;
    const newExp = (character.experiencia || 0) + achievement.recompensa.exp;
    const { error: updateError } = await supabase
      .from('characters')
      .update({ ryo: newRyo, experiencia: newExp })
      .eq('id', character.id);
    if (updateError) {
      return NextResponse.json({
        success: false,
        error: { type: '/errors/internal-server-error', title: 'Internal Server Error', status: 500, detail: 'Failed to update character rewards', instance: request.url }
      }, { status: 500 });
    }

    // Log de recompensa
    const { error: logError } = await supabase
      .from('quest_reward_logs')
      .insert({
        user_id: user.id,
        tipo: 'achievement',
        moeda: achievement.recompensa.ryo,
        experiencia: achievement.recompensa.exp,
        descricao: `Achievement ${achievement.id} claimed`,
        detalhes: { achievementId: achievement.id },
      });
    if (logError) {
      return NextResponse.json({
        success: false,
        error: { type: '/errors/internal-server-error', title: 'Internal Server Error', status: 500, detail: 'Failed to log reward', instance: request.url }
      }, { status: 500 });
    }

    return NextResponse.json({ success: true, data: { achievementId: achievement.id, reward: achievement.recompensa } });
  } catch (err) {
    console.error('Erro ao resgatar conquista:', err);
    return NextResponse.json({
      success: false,
      error: { type: '/errors/internal-server-error', title: 'Internal Server Error', status: 500, detail: 'Unexpected error claiming achievement', instance: request.url }
    }, { status: 500 });
  }
}