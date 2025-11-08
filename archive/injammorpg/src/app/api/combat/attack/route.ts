import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { withIdempotency } from '@/lib/idempotency';

interface AttackRequest {
  targetId: string;
  attackType: 'physical' | 'ninjutsu' | 'genjutsu' | 'taijutsu';
  power: number;
}

interface AttackResponse {
  success: boolean;
  data: {
    attackId: string;
    attackerId: string;
    targetId: string;
    damage: number;
    attackType: string;
    timestamp: string;
  };
}

async function attackHandler(req: NextRequest): Promise<NextResponse> {
  try {
    const body: AttackRequest = await req.json();
    const userId = req.headers.get('x-user-id');

    if (!userId) {
      return NextResponse.json(
        {
          type: '/errors/unauthorized',
          title: 'Unauthorized',
          status: 401,
          detail: 'User ID is required',
          instance: req.url,
        },
        { status: 401 }
      );
    }

    // Validate request body
    if (!body.targetId || !body.attackType || body.power === undefined) {
      return NextResponse.json(
        {
          type: '/errors/validation-failed',
          title: 'Validation Failed',
          status: 400,
          detail: 'Missing required fields: targetId, attackType, or power',
          instance: req.url,
          errors: {
            targetId: !body.targetId ? ['Target ID is required'] : [],
            attackType: !body.attackType ? ['Attack type is required'] : [],
            power: body.power === undefined ? ['Power is required'] : [],
          },
        },
        { status: 400 }
      );
    }

    // Validate attack type
    const validAttackTypes = ['physical', 'ninjutsu', 'genjutsu', 'taijutsu'];
    if (!validAttackTypes.includes(body.attackType)) {
      return NextResponse.json(
        {
          type: '/errors/validation-failed',
          title: 'Validation Failed',
          status: 400,
          detail: 'Invalid attack type',
          instance: req.url,
          errors: {
            attackType: [`Must be one of: ${validAttackTypes.join(', ')}`],
          },
        },
        { status: 400 }
      );
    }

    // Check if attacker exists and has enough energy
    const { data: attacker, error: attackerError } = await supabase
      .from('usuarios')
      .select('id, energia, nivel')
      .eq('id', userId)
      .single();

    if (attackerError || !attacker) {
      return NextResponse.json(
        {
          type: '/errors/not-found',
          title: 'Not Found',
          status: 404,
          detail: 'Attacker not found',
          instance: req.url,
        },
        { status: 404 }
      );
    }

    // Check if attacker has enough energy
    if (attacker.energia < body.power) {
      return NextResponse.json(
        {
          type: '/errors/insufficient-energy',
          title: 'Insufficient Energy',
          status: 400,
          detail: 'Not enough energy to perform this attack',
          instance: req.url,
          errors: {
            energy: [`Required: ${body.power}, Available: ${attacker.energia}`],
          },
        },
        { status: 400 }
      );
    }

    // Check if target exists
    const { data: target, error: targetError } = await supabase
      .from('usuarios')
      .select('id, vida, nivel')
      .eq('id', body.targetId)
      .single();

    if (targetError || !target) {
      return NextResponse.json(
        {
          type: '/errors/not-found',
          title: 'Not Found',
          status: 404,
          detail: 'Target not found',
          instance: req.url,
        },
        { status: 404 }
      );
    }

    // Calculate damage based on power, levels, and attack type
    const baseDamage = body.power;
    const levelDifference = Math.max(0, attacker.nivel - target.nivel);
    const damageMultiplier = 1 + (levelDifference * 0.1);
    const finalDamage = Math.round(baseDamage * damageMultiplier);

    // Create combat log entry
    const { data: combatLog, error: combatError } = await supabase
      .from('combates')
      .insert({
        atacante_id: userId,
        alvo_id: body.targetId,
        tipo_ataque: body.attackType,
        dano: finalDamage,
        poder: body.power,
        timestamp: new Date().toISOString(),
      })
      .select()
      .single();

    if (combatError) {
      return NextResponse.json(
        {
          type: '/errors/internal-server-error',
          title: 'Internal Server Error',
          status: 500,
          detail: 'Failed to record combat action',
          instance: req.url,
        },
        { status: 500 }
      );
    }

    // Update attacker's energy
    const { error: energyError } = await supabase
      .from('usuarios')
      .update({ energia: attacker.energia - body.power })
      .eq('id', userId);

    if (energyError) {
      return NextResponse.json(
        {
          type: '/errors/internal-server-error',
          title: 'Internal Server Error',
          status: 500,
          detail: 'Failed to update attacker energy',
          instance: req.url,
        },
        { status: 500 }
      );
    }

    // Update target's health
    const newHealth = Math.max(0, target.vida - finalDamage);
    const { error: healthError } = await supabase
      .from('usuarios')
      .update({ vida: newHealth })
      .eq('id', body.targetId);

    if (healthError) {
      return NextResponse.json(
        {
          type: '/errors/internal-server-error',
          title: 'Internal Server Error',
          status: 500,
          detail: 'Failed to update target health',
          instance: req.url,
        },
        { status: 500 }
      );
    }

    const response: AttackResponse = {
      success: true,
      data: {
        attackId: combatLog.id,
        attackerId: userId,
        targetId: body.targetId,
        damage: finalDamage,
        attackType: body.attackType,
        timestamp: combatLog.timestamp,
      },
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('Combat attack error:', error);
    return NextResponse.json(
      {
        type: '/errors/internal-server-error',
        title: 'Internal Server Error',
        status: 500,
        detail: 'An unexpected error occurred while processing the attack',
        instance: req.url,
      },
      { status: 500 }
    );
  }
}

// Export the handler wrapped with idempotency middleware
export const POST = withIdempotency(attackHandler, {
  endpoint: