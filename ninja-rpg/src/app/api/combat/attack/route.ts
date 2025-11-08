import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase-server';

interface AttackRequest {
  targetId: string;
  attackType: 'physical' | 'ninjutsu' | 'genjutsu' | 'taijutsu';
  power: number;
  chakraCost?: number;
}

interface AttackResponse {
  success: boolean;
  data?: {
    attackId: string;
    attackerId: string;
    targetId: string;
    damage: number;
    attackType: string;
    timestamp: string;
    hit: boolean;
    critical: boolean;
  };
  error?: {
    type: string;
    title: string;
    status: number;
    detail: string;
    instance: string;
    errors?: Record<string, string[]>;
  };
}

// Função auxiliar para calcular dano baseado em estatísticas
function calculateDamage(
  attackerStats: any,
  targetStats: any,
  attackType: string,
  power: number
): number {
  let attackerPower = 0;
  let targetDefense = 0;

  // Determinar poder do atacante baseado no tipo de ataque
  switch (attackType) {
    case 'physical':
    case 'taijutsu':
      attackerPower = attackerStats.forca + attackerStats.agilidade;
      targetDefense = targetStats.resistencia;
      break;
    case 'ninjutsu':
      attackerPower = attackerStats.chakra + attackerStats.inteligencia;
      targetDefense = targetStats.chakra + targetStats.resistencia;
      break;
    case 'genjutsu':
      attackerPower = attackerStats.inteligencia * 1.5;
      targetDefense = targetStats.inteligencia;
      break;
    default:
      attackerPower = attackerStats.forca;
      targetDefense = targetStats.resistencia;
  }

  // Calcular dano base
  const baseDamage = (attackerPower / 10) * power;
  const defenseReduction = targetDefense / 20;
  const levelDifference = Math.max(0, attackerStats.nivel - targetStats.nivel);
  const damageMultiplier = 1 + (levelDifference * 0.1);

  // Dano final com variação aleatória (±10%)
  const finalDamage = Math.round(
    (baseDamage * (1 - defenseReduction / 100)) * damageMultiplier * (0.9 + Math.random() * 0.2)
  );

  return Math.max(1, finalDamage); // Garantir pelo menos 1 de dano
}

// Função auxiliar para calcular custo de energia
function calculateEnergyCost(power: number, attackType: string): number {
  const baseCost = Math.round(power * 0.8);
  
  // Ajustar custo baseado no tipo de ataque
  switch (attackType) {
    case 'ninjutsu':
      return Math.round(baseCost * 1.2); // Ninjutsu custa mais energia
    case 'genjutsu':
      return Math.round(baseCost * 1.1); // Genjutsu custa um pouco mais
    default:
      return baseCost;
  }
}

// Função auxiliar para calcular acerto e crítico
function calculateHitAndCrit(attackerStats: any, targetStats: any, attackType: string) {
  const attackerAgi = attackerStats.agilidade ?? 100;
  const targetAgi = targetStats.agilidade ?? 100;
  const targetDef = targetStats.resistencia ?? 100;

  let hitChance = 0.85 + (attackerAgi - targetAgi) * 0.002 - (targetDef * 0.0005);
  hitChance = Math.max(0.25, Math.min(0.95, hitChance));

  const attackerInt = attackerStats.inteligencia ?? 100;
  let critChance = 0.10 + (attackerInt * 0.0008) + (attackerAgi * 0.0004);
  if (attackType === 'taijutsu') critChance += 0.02;
  if (attackType === 'ninjutsu') critChance += 0.03;
  critChance = Math.max(0.02, Math.min(0.30, critChance));

  const hit = Math.random() < hitChance;
  const critical = hit && Math.random() < critChance;
  const critMultiplier = critical ? 1.5 : 1.0;
  return { hit, critical, critMultiplier };
}

export async function POST(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  try {
    const body: AttackRequest = await request.json();
    
    // Obter ID do usuário do header (será adicionado por middleware de autenticação)
    const userId = request.headers.get('x-user-id');

    if (!userId) {
      return NextResponse.json(
        {
          success: false,
          error: {
            type: '/errors/unauthorized',
            title: 'Unauthorized',
            status: 401,
            detail: 'User ID is required',
            instance: request.url,
          },
        },
        { status: 401 }
      );
    }

    // Validar corpo da requisição
    if (!body.targetId || !body.attackType || body.power === undefined) {
      return NextResponse.json(
        {
          success: false,
          error: {
            type: '/errors/validation-failed',
            title: 'Validation Failed',
            status: 400,
            detail: 'Missing required fields: targetId, attackType, or power',
            instance: request.url,
            errors: {
              targetId: !body.targetId ? ['Target ID is required'] : [],
              attackType: !body.attackType ? ['Attack type is required'] : [],
              power: body.power === undefined ? ['Power is required'] : [],
            },
          },
        },
        { status: 400 }
      );
    }

    // Validar tipo de ataque
    const validAttackTypes = ['physical', 'ninjutsu', 'genjutsu', 'taijutsu'];
    if (!validAttackTypes.includes(body.attackType)) {
      return NextResponse.json(
        {
          success: false,
          error: {
            type: '/errors/validation-failed',
            title: 'Validation Failed',
            status: 400,
            detail: 'Invalid attack type',
            instance: request.url,
            errors: {
              attackType: [`Must be one of: ${validAttackTypes.join(', ')}`],
            },
          },
        },
        { status: 400 }
      );
    }

    // Verificar se o alvo não é o próprio usuário
    if (body.targetId === userId) {
      return NextResponse.json(
        {
          success: false,
          error: {
            type: '/errors/validation-failed',
            title: 'Validation Failed',
            status: 400,
            detail: 'Cannot attack yourself',
            instance: request.url,
          },
        },
        { status: 400 }
      );
    }

    // Buscar estatísticas do atacante
    // Resolver characterId do atacante
    const { data: character } = await supabase
      .from('characters')
      .select('id')
      .eq('user_id', userId)
      .single();
    const attackerCharacterId = character?.id;

    if (!attackerCharacterId) {
      return NextResponse.json(
        {
          success: false,
          error: {
            type: '/errors/not-found',
            title: 'Not Found',
            status: 404,
            detail: 'Attacker character not found',
            instance: request.url,
          },
        },
        { status: 404 }
      );
    }

    const { data: attackerStats, error: attackerError } = await supabase
      .from('estatisticas_ninja')
      .select('*')
      .eq('ninja_id', attackerCharacterId)
      .single();

    if (attackerError || !attackerStats) {
      return NextResponse.json(
        {
          success: false,
          error: {
            type: '/errors/not-found',
            title: 'Not Found',
            status: 404,
            detail: 'Attacker stats not found. Please create a character first.',
            instance: request.url,
          },
        },
        { status: 404 }
      );
    }

    // Buscar estatísticas do alvo
    const { data: targetStats, error: targetError } = await supabase
      .from('estatisticas_ninja')
      .select('*')
      .eq('ninja_id', body.targetId)
      .single();

    if (targetError || !targetStats) {
      return NextResponse.json(
        {
          success: false,
          error: {
            type: '/errors/not-found',
            title: 'Not Found',
            status: 404,
            detail: 'Target not found',
            instance: request.url,
          },
        },
        { status: 404 }
      );
    }

    // Calcular custo de energia/chakra
    const baseCost = calculateEnergyCost(body.power, body.attackType);
    const chakraCost = typeof body.chakraCost === 'number' ? body.chakraCost : baseCost;
    const usesChakra = body.attackType === 'ninjutsu' || body.attackType === 'genjutsu';
    if (usesChakra) {
      if ((attackerStats.chakra ?? 0) < chakraCost) {
        return NextResponse.json(
          {
            success: false,
            error: {
              type: '/errors/insufficient-chakra',
              title: 'Insufficient Chakra',
              status: 400,
              detail: 'Not enough chakra to perform this attack',
              instance: request.url,
              errors: {
                chakra: [`Required: ${chakraCost}, Available: ${attackerStats.chakra}`],
              },
            },
          },
          { status: 400 }
        );
      }
    } else {
      if ((attackerStats.vida ?? 0) < baseCost) {
        return NextResponse.json(
          {
            success: false,
            error: {
              type: '/errors/insufficient-energy',
              title: 'Insufficient Energy',
              status: 400,
              detail: 'Not enough energy to perform this attack',
              instance: request.url,
              errors: {
                energy: [`Required: ${baseCost}, Available: ${attackerStats.vida}`],
              },
            },
          },
          { status: 400 }
        );
      }
    }

    // Calcular acerto/critico e dano
    const { hit, critical, critMultiplier } = calculateHitAndCrit(attackerStats, targetStats, body.attackType);
    let damage = 0;
    if (hit) {
      damage = Math.round(calculateDamage(attackerStats, targetStats, body.attackType, body.power) * critMultiplier);
    }
    const newHealth = Math.max(0, targetStats.vida - damage);

    // Criar registro de combate
    const { data: combatLog, error: combatError } = await supabase
      .from('combates')
      .insert({
        atacante_id: attackerCharacterId,
        alvo_id: body.targetId,
        tipo_ataque: body.attackType,
        dano: damage,
        poder: body.power,
        timestamp: new Date().toISOString(),
      })
      .select()
      .single();

    if (combatError) {
      console.error('Erro ao criar registro de combate:', combatError);
      return NextResponse.json(
        {
          success: false,
          error: {
            type: '/errors/internal-server-error',
            title: 'Internal Server Error',
            status: 500,
            detail: 'Failed to record combat action',
            instance: request.url,
          },
        },
        { status: 500 }
      );
    }

    // Atualizar recursos do atacante
    let energyError = null as any;
    if (usesChakra) {
      const { error } = await supabase
        .from('estatisticas_ninja')
        .update({ chakra: Math.max(0, (attackerStats.chakra ?? 0) - chakraCost) })
        .eq('ninja_id', attackerCharacterId);
      energyError = error;
    } else {
      const { error } = await supabase
        .from('estatisticas_ninja')
        .update({ vida: Math.max(0, (attackerStats.vida ?? 0) - baseCost) })
        .eq('ninja_id', attackerCharacterId);
      energyError = error;
    }

    if (energyError) {
      console.error('Erro ao atualizar energia:', energyError);
      return NextResponse.json(
        {
          success: false,
          error: {
            type: '/errors/internal-server-error',
            title: 'Internal Server Error',
            status: 500,
            detail: 'Failed to update attacker energy',
            instance: request.url,
          },
        },
        { status: 500 }
      );
    }

    // Atualizar vida do alvo apenas se houve acerto
    let healthError = null as any;
    if (hit) {
      const { error } = await supabase
        .from('estatisticas_ninja')
        .update({ vida: newHealth })
        .eq('ninja_id', body.targetId);
      healthError = error;
    }

    if (healthError) {
      console.error('Erro ao atualizar vida do alvo:', healthError);
      return NextResponse.json(
        {
          success: false,
          error: {
            type: '/errors/internal-server-error',
            title: 'Internal Server Error',
            status: 500,
            detail: 'Failed to update target health',
            instance: request.url,
          },
        },
        { status: 500 }
      );
    }

    // Verificar se o alvo foi derrotado
    if (hit && newHealth === 0) {
      // Adicionar lógica de derrota aqui (XP, recompensas, etc.)
      console.log(`Alvo ${body.targetId} foi derrotado!`);

      // Recompensas: XP e Ryo com base no nível do alvo
      try {
        const { data: targetCharacter } = await supabase
          .from('characters')
          .select('id, level, ryo, experience')
          .eq('id', body.targetId)
          .single();
        const targetLevel = targetCharacter?.level ?? 1;
        const xpReward = 20 + targetLevel * 5;
        const ryoReward = 10 + targetLevel * 5;
        const { data: attackerCharacter } = await supabase
          .from('characters')
          .select('experience, ryo')
          .eq('id', attackerCharacterId)
          .single();
        await supabase
          .from('characters')
          .update({
            experience: (attackerCharacter?.experience ?? 0) + xpReward,
            ryo: (attackerCharacter?.ryo ?? 0) + ryoReward,
          })
          .eq('id', attackerCharacterId);
      } catch (rewardErr) {
        console.error('Erro ao aplicar recompensas de combate:', rewardErr);
      }
      
      // Atualizar progresso de missões de combate
      try {
        const { QuestIntegrationService } = await import('@/services/questIntegrationService');
        const questIntegrationService = new QuestIntegrationService(supabase);
        await questIntegrationService.updateCombatProgress(
          userId,
          attackerCharacterId,
          {
            targetId: body.targetId,
            targetType: 'player',
            damageDealt: damage,
            defeated: newHealth <= 0,
            attackType: body.attackType,
          }
        );
      } catch (questError) {
        console.error('Erro ao atualizar progresso de missão:', questError);
        // Não falhar o ataque se houver erro na missão
      }
    } else {
      // Atualizar progresso de missões de combate para ataques normais
      try {
        const { QuestIntegrationService } = await import('@/services/questIntegrationService');
        const questIntegrationService = new QuestIntegrationService(supabase);
        await questIntegrationService.updateCombatProgress(
          userId,
          attackerCharacterId,
          {
            targetId: body.targetId,
            targetType: 'player',
            damageDealt: damage,
            defeated: false,
            attackType: body.attackType,
          }
        );
      } catch (questError) {
        console.error('Erro ao atualizar progresso de missão:', questError);
        // Não falhar o ataque se houver erro na missão
      }
    }

    const response: AttackResponse = {
      success: true,
      data: {
        attackId: combatLog.id,
        attackerId: attackerCharacterId,
        targetId: body.targetId,
        damage,
        attackType: body.attackType,
        timestamp: combatLog.timestamp,
        hit,
        critical,
      },
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('Erro no sistema de combate:', error);
    return NextResponse.json(
      {
        success: false,
        error: {
          type: '/errors/internal-server-error',
          title: 'Internal Server Error',
          status: 500,
          detail: 'An unexpected error occurred while processing the attack',
          instance: request.url,
        },
      },
      { status: 500 }
    );
  }
}