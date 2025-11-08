import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase-server';

interface EnemyAttackRequest {
  enemyId: string; // atacante (NPC ou outro personagem)
  attackType: 'physical' | 'ninjutsu' | 'genjutsu' | 'taijutsu';
  power: number;
}

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  try {
    const body: EnemyAttackRequest = await request.json();
    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return NextResponse.json({
        success: false,
        error: {
          type: '/errors/unauthorized',
          title: 'Unauthorized',
          status: 401,
          detail: 'User ID is required',
          instance: request.url,
        },
      }, { status: 401 });
    }

    if (!body.enemyId || !body.attackType || typeof body.power !== 'number') {
      return NextResponse.json({
        success: false,
        error: {
          type: '/errors/validation-failed',
          title: 'Validation Failed',
          status: 400,
          detail: 'Missing enemyId, attackType or power',
          instance: request.url,
        },
      }, { status: 400 });
    }

    // Resolver characterId do alvo (jogador)
    const { data: character } = await supabase
      .from('characters')
      .select('id')
      .eq('user_id', userId)
      .single();
    const targetCharacterId = character?.id;
    if (!targetCharacterId) {
      return NextResponse.json({
        success: false,
        error: {
          type: '/errors/not-found',
          title: 'Not Found',
          status: 404,
          detail: 'Player character not found',
          instance: request.url,
        },
      }, { status: 404 });
    }

    // Buscar estatísticas do atacante (inimigo)
    const { data: attackerStats } = await supabase
      .from('estatisticas_ninja')
      .select('*')
      .eq('ninja_id', body.enemyId)
      .single();

    // Buscar estatísticas do alvo (jogador)
    const { data: targetStats } = await supabase
      .from('estatisticas_ninja')
      .select('*')
      .eq('ninja_id', targetCharacterId)
      .single();

    if (!attackerStats || !targetStats) {
      return NextResponse.json({
        success: false,
        error: {
          type: '/errors/not-found',
          title: 'Not Found',
          status: 404,
          detail: 'Stats not found',
          instance: request.url,
        },
      }, { status: 404 });
    }

    // Calcular hit/miss e dano simples (reaproveitar lógica básica)
    const attackerPower = (body.attackType === 'ninjutsu')
      ? (attackerStats.chakra + attackerStats.inteligencia)
      : (attackerStats.forca + attackerStats.agilidade);
    const targetDefense = targetStats.resistencia + (body.attackType === 'ninjutsu' ? targetStats.chakra : 0);
    const baseDamage = Math.round((attackerPower / 10) * body.power);
    const hitChance = Math.max(0.3, Math.min(0.9, 0.8 + (attackerStats.agilidade - targetStats.agilidade) * 0.002));
    const hit = Math.random() < hitChance;
    let damage = 0;
    if (hit) {
      const reduction = targetDefense / 20;
      damage = Math.max(1, Math.round(baseDamage * (1 - reduction / 100)));
    }
    const newHealth = Math.max(0, targetStats.vida - damage);

    // Log de combate
    const { data: log } = await supabase
      .from('combates')
      .insert({
        atacante_id: body.enemyId,
        alvo_id: targetCharacterId,
        tipo_ataque: body.attackType,
        dano: damage,
        poder: body.power,
        timestamp: new Date().toISOString(),
      })
      .select()
      .single();

    // Atualizar vida do alvo (somente nosso próprio personagem, permitido pelo RLS)
    if (hit) {
      await supabase
        .from('estatisticas_ninja')
        .update({ vida: newHealth })
        .eq('ninja_id', targetCharacterId);
    }

    return NextResponse.json({
      success: true,
      data: {
        attackId: log?.id ?? `${Date.now()}`,
        attackerId: body.enemyId,
        targetId: targetCharacterId,
        damage,
        attackType: body.attackType,
        timestamp: log?.timestamp ?? new Date().toISOString(),
        hit,
        critical: false,
      },
    });
  } catch (err) {
    console.error('Erro em enemy-attack:', err);
    return NextResponse.json({
      success: false,
      error: {
        type: '/errors/internal-server-error',
        title: 'Internal Server Error',
        status: 500,
        detail: 'An unexpected error occurred',
        instance: request.url,
      },
    }, { status: 500 });
  }
}