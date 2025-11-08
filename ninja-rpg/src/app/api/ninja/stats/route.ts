import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase-server';

// Tipos para as estatísticas do ninja
export interface NinjaStats {
  id: string;
  ninja_id: string;
  forca: number;
  agilidade: number;
  inteligencia: number;
  chakra: number;
  resistencia: number;
  vida: number;
  nivel: number;
  pontos_treinamento: number;
  created_at: string;
  updated_at: string;
}

export interface UpdateStatsRequest {
  atributo: 'forca' | 'agilidade' | 'inteligencia' | 'chakra' | 'resistencia' | 'vida';
  pontos: number;
}

export interface LevelUpRequest {
  novo_nivel: number;
}

// GET /api/ninja/stats - Obter estatísticas do ninja do usuário autenticado
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    
    // Verificar autenticação
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Não autenticado' },
        { status: 401 }
      );
    }

    // Buscar personagem do usuário
    const { data: character, error: characterError } = await supabase
      .from('characters')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (characterError || !character) {
      return NextResponse.json(
        { error: 'Personagem não encontrado' },
        { status: 404 }
      );
    }

    // Buscar estatísticas do ninja
    const { data: stats, error: statsError } = await supabase
      .from('estatisticas_ninja')
      .select('*')
      .eq('ninja_id', character.id)
      .single();

    if (statsError || !stats) {
      return NextResponse.json(
        { error: 'Estatísticas não encontradas' },
        { status: 404 }
      );
    }

    return NextResponse.json({ stats });
  } catch (error) {
    console.error('Erro ao buscar estatísticas:', error);
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}

// POST /api/ninja/stats/training - Aplicar treinamento
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    
    // Verificar autenticação
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Não autenticado' },
        { status: 401 }
      );
    }

    const body: UpdateStatsRequest = await request.json();
    
    // Validar dados de entrada
    if (!body.atributo || !body.pontos || body.pontos <= 0) {
      return NextResponse.json(
        { error: 'Dados inválidos' },
        { status: 400 }
      );
    }

    const atributosValidos = ['forca', 'agilidade', 'inteligencia', 'chakra', 'resistencia', 'vida'];
    if (!atributosValidos.includes(body.atributo)) {
      return NextResponse.json(
        { error: 'Atributo inválido' },
        { status: 400 }
      );
    }

    // Buscar personagem do usuário
    const { data: character, error: characterError } = await supabase
      .from('characters')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (characterError || !character) {
      return NextResponse.json(
        { error: 'Personagem não encontrado' },
        { status: 404 }
      );
    }

    // Chamar função do banco de dados para aplicar treinamento
    const { data: result, error: functionError } = await supabase
      .rpc('aplicar_treinamento', {
        p_ninja_id: character.id,
        p_atributo: body.atributo,
        p_pontos: body.pontos
      });

    if (functionError) {
      return NextResponse.json(
        { error: functionError.message },
        { status: 400 }
      );
    }

    if (!result || !result.success) {
      return NextResponse.json(
        { error: result?.message || 'Erro ao aplicar treinamento' },
        { status: 400 }
      );
    }

    // Buscar estatísticas atualizadas
    const { data: updatedStats, error: statsError } = await supabase
      .from('estatisticas_ninja')
      .select('*')
      .eq('ninja_id', character.id)
      .single();

    if (statsError || !updatedStats) {
      return NextResponse.json(
        { error: 'Erro ao buscar estatísticas atualizadas' },
        { status: 500 }
      );
    }

    return NextResponse.json({ 
      message: result.message,
      stats: updatedStats 
    });
  } catch (error) {
    console.error('Erro ao aplicar treinamento:', error);
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}

// PUT /api/ninja/stats/levelup - Atualizar nível
export async function PUT(request: NextRequest) {
  try {
    const supabase = await createClient();
    
    // Verificar autenticação
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Não autenticado' },
        { status: 401 }
      );
    }

    const body: LevelUpRequest = await request.json();
    
    // Validar novo nível
    if (!body.novo_nivel || body.novo_nivel < 1 || body.novo_nivel > 2000000000) {
      return NextResponse.json(
        { error: 'Nível inválido' },
        { status: 400 }
      );
    }

    // Buscar personagem do usuário
    const { data: character, error: characterError } = await supabase
      .from('characters')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (characterError || !character) {
      return NextResponse.json(
        { error: 'Personagem não encontrado' },
        { status: 404 }
      );
    }

    // Atualizar nível nas estatísticas
    const { data: updatedStats, error: updateError } = await supabase
      .from('estatisticas_ninja')
      .update({ 
        nivel: body.novo_nivel,
        forca: 100 + (body.novo_nivel * 10),
        agilidade: 100 + (body.novo_nivel * 10),
        inteligencia: 100 + (body.novo_nivel * 10),
        chakra: 100 + (body.novo_nivel * 10),
        resistencia: 100 + (body.novo_nivel * 10),
        vida: 100 + (body.novo_nivel * 10),
        updated_at: new Date().toISOString()
      })
      .eq('ninja_id', character.id)
      .select()
      .single();

    if (updateError || !updatedStats) {
      return NextResponse.json(
        { error: 'Erro ao atualizar nível' },
        { status: 500 }
      );
    }

    return NextResponse.json({ 
      message: 'Nível atualizado com sucesso',
      stats: updatedStats 
    });
  } catch (error) {
    console.error('Erro ao atualizar nível:', error);
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}