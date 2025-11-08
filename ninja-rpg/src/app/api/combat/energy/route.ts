import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase-server';

interface EnergyRestoreRequest {
  amount?: number; // Opcional, se não fornecido usa o valor padrão
  type?: 'natural' | 'item' | 'skill' | 'rest';
}

interface EnergyRestoreResponse {
  success: boolean;
  data?: {
    ninjaId: string;
    oldEnergy: number;
    newEnergy: number;
    restoredAmount: number;
    maxEnergy: number;
    timestamp: string;
  };
  error?: {
    type: string;
    title: string;
    status: number;
    detail: string;
    instance: string;
  };
}

// Função auxiliar para calcular energia máxima baseada no nível
function calculateMaxEnergy(level: number): number {
  // Energia base: 100 + (nível * 10)
  return 100 + level * 10;
}

// Função auxiliar para calcular regeneração natural
function calculateNaturalRegen(level: number): number {
  // Regeneração natural: 5 + (nível * 1) a cada 5 minutos
  return 5 + level;
}

export async function POST(req: NextRequest) {
  try {
    const supabase = createSupabaseServerClient();
    const body: EnergyRestoreRequest = await req.json();
    const userId = req.headers.get('x-user-id');
    let characterId = req.headers.get('x-character-id');

    if (!userId) {
      return NextResponse.json(
        {
          success: false,
          error: {
            type: '/errors/unauthorized',
            title: 'Unauthorized',
            status: 401,
            detail: 'User ID is required',
            instance: req.url,
          },
        },
        { status: 401 }
      );
    }

    // Resolver characterId se não foi enviado
    if (!characterId) {
      const { data: character } = await supabase
        .from('characters')
        .select('id')
        .eq('user_id', userId)
        .single();
      characterId = character?.id ?? null;
    }

    if (!characterId) {
      return NextResponse.json(
        {
          success: false,
          error: {
            type: '/errors/not-found',
            title: 'Not Found',
            status: 404,
            detail: 'Character not found for user',
            instance: req.url,
          },
        },
        { status: 404 }
      );
    }

    // Buscar estatísticas do ninja
    const { data: ninjaStats, error: statsError } = await supabase
      .from('estatisticas_ninja')
      .select('ninja_id, vida, nivel')
      .eq('ninja_id', characterId)
      .single();

    if (statsError || !ninjaStats) {
      return NextResponse.json(
        {
          success: false,
          error: {
            type: '/errors/not-found',
            title: 'Not Found',
            status: 404,
            detail: 'Ninja stats not found. Please create a character first.',
            instance: req.url,
          },
        },
        { status: 404 }
      );
    }

    const maxEnergy = calculateMaxEnergy(ninjaStats.nivel);
    const currentEnergy = ninjaStats.vida; // Vida é usada como energia no sistema

    // Determinar quantidade a restaurar
    let restoreAmount: number;
    let finalEnergy: number;

    switch (body.type) {
      case 'natural':
        restoreAmount = calculateNaturalRegen(ninjaStats.nivel);
        break;
      case 'item':
        restoreAmount = body.amount || 50; // Padrão: 50 de energia
        break;
      case 'skill':
        restoreAmount = body.amount || 30; // Habilidades geralmente restauram menos
        break;
      case 'rest':
        restoreAmount = Math.round(maxEnergy * 0.3); // Descanso restaura 30% da energia máxima
        break;
      default:
        restoreAmount = body.amount || calculateNaturalRegen(ninjaStats.nivel);
    }

    // Garantir que não ultrapasse o máximo
    finalEnergy = Math.min(maxEnergy, currentEnergy + restoreAmount);
    const actualRestored = finalEnergy - currentEnergy;

    // Se não houver nada para restaurar
    if (actualRestored <= 0) {
      return NextResponse.json(
        {
          success: false,
          error: {
            type: '/errors/already-full',
            title: 'Already Full',
            status: 400,
            detail: 'Energy is already at maximum',
            instance: req.url,
          },
        },
        { status: 400 }
      );
    }

    // Atualizar energia no banco de dados
    const { error: updateError } = await supabase
      .from('estatisticas_ninja')
      .update({ vida: finalEnergy })
      .eq('ninja_id', characterId);

    if (updateError) {
      console.error('Erro ao atualizar energia:', updateError);
      return NextResponse.json(
        {
          success: false,
          error: {
            type: '/errors/internal-server-error',
            title: 'Internal Server Error',
            status: 500,
            detail: 'Failed to update energy',
            instance: req.url,
          },
        },
        { status: 500 }
      );
    }

    // Criar log de restauração de energia
    await supabase.from('energy_logs').insert({
      ninja_id: characterId,
      tipo: body.type || 'natural',
      quantidade: actualRestored,
      energia_anterior: currentEnergy,
      energia_nova: finalEnergy,
      timestamp: new Date().toISOString(),
    });

    const response: EnergyRestoreResponse = {
      success: true,
      data: {
        ninjaId: characterId as string,
        oldEnergy: currentEnergy,
        newEnergy: finalEnergy,
        restoredAmount: actualRestored,
        maxEnergy,
        timestamp: new Date().toISOString(),
      },
    };

    return NextResponse.json(response);
  } catch (error) {
    console.error('Erro ao restaurar energia:', error);
    return NextResponse.json(
      {
        success: false,
        error: {
          type: '/errors/internal-server-error',
          title: 'Internal Server Error',
          status: 500,
          detail: 'An unexpected error occurred while restoring energy',
          instance: req.url,
        },
      },
      { status: 500 }
    );
  }
}

// Endpoint GET para obter informações de energia
export async function GET(req: NextRequest) {
  try {
    const supabase = createSupabaseServerClient();
    const userId = req.headers.get('x-user-id');
    let characterId = req.headers.get('x-character-id');

    if (!userId) {
      return NextResponse.json(
        {
          success: false,
          error: {
            type: '/errors/unauthorized',
            title: 'Unauthorized',
            status: 401,
            detail: 'User ID is required',
            instance: req.url,
          },
        },
        { status: 401 }
      );
    }

    if (!characterId) {
      const { data: character } = await supabase
        .from('characters')
        .select('id')
        .eq('user_id', userId)
        .single();
      characterId = character?.id ?? null;
    }

    if (!characterId) {
      return NextResponse.json(
        {
          success: false,
          error: {
            type: '/errors/not-found',
            title: 'Not Found',
            status: 404,
            detail: 'Character not found for user',
            instance: req.url,
          },
        },
        { status: 404 }
      );
    }

    // Buscar estatísticas do ninja
    const { data: ninjaStats, error: statsError } = await supabase
      .from('estatisticas_ninja')
      .select('ninja_id, vida, nivel')
      .eq('ninja_id', characterId)
      .single();

    if (statsError || !ninjaStats) {
      return NextResponse.json(
        {
          success: false,
          error: {
            type: '/errors/not-found',
            title: 'Not Found',
            status: 404,
            detail: 'Ninja stats not found',
            instance: req.url,
          },
        },
        { status: 404 }
      );
    }

    const maxEnergy = calculateMaxEnergy(ninjaStats.nivel);
    const currentEnergy = ninjaStats.vida;

    return NextResponse.json({
      success: true,
      data: {
        ninjaId: characterId as string,
        currentEnergy,
        maxEnergy,
        percentage: Math.round((currentEnergy / maxEnergy) * 100),
        nextRegenTime: new Date(Date.now() + 5 * 60 * 1000).toISOString(), // Próxima regeneração em 5 minutos
      },
    });
  } catch (error) {
    console.error('Erro ao obter informações de energia:', error);
    return NextResponse.json(
      {
        success: false,
        error: {
          type: '/errors/internal-server-error',
          title: 'Internal Server Error',
          status: 500,
          detail: 'An unexpected error occurred while fetching energy info',
          instance: req.url,
        },
      },
      { status: 500 }
    );
  }
}