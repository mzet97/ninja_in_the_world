import { createRouteHandlerClient } from '@supabase/auth-helpers-nextjs';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

interface CreatePlayerRequest {
  email: string;
  username: string;
  nickname?: string;
  password: string;
  level: number;
  experience: number;
  coins: number;
  gems: number;
  is_active: boolean;
  character: {
    name: string;
    village: string;
    clan?: string;
  };
}

// Função auxiliar para gerar hash de senha (simulação - em produção use bcrypt)
async function hashPassword(password: string): Promise<string> {
  // Em produção, use bcrypt ou similar
  return Buffer.from(password).toString('base64');
}

// Função auxiliar para calcular atributos baseados no nível
function calculateCharacterAttributes(level: number) {
  const baseAttributes = {
    health: 100,
    max_health: 100,
    chakra: 50,
    max_chakra: 50,
    strength: 10,
    agility: 10,
    intelligence: 10,
    stamina: 10,
    taijutsu: 5,
    ninjutsu: 5,
    genjutsu: 5
  };

  // Aumentar atributos baseados no nível
  const multiplier = Math.floor(level / 10) + 1;
  
  return {
    health: baseAttributes.health + (multiplier * 20),
    max_health: baseAttributes.max_health + (multiplier * 20),
    chakra: baseAttributes.chakra + (multiplier * 10),
    max_chakra: baseAttributes.max_chakra + (multiplier * 10),
    strength: baseAttributes.strength + (multiplier * 2),
    agility: baseAttributes.agility + (multiplier * 2),
    intelligence: baseAttributes.intelligence + (multiplier * 2),
    stamina: baseAttributes.stamina + (multiplier * 2),
    taijutsu: baseAttributes.taijutsu + multiplier,
    ninjutsu: baseAttributes.ninjutsu + multiplier,
    genjutsu: baseAttributes.genjutsu + multiplier
  };
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createRouteHandlerClient({ cookies });
    
    // Verificar autenticação
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json(
        { error: 'Não autorizado' },
        { status: 401 }
      );
    }

    // Verificar permissões
    const { data: adminData, error: adminError } = await supabase
      .from('users')
      .select('role, permissions')
      .eq('id', user.id)
      .single();

    if (adminError || !adminData) {
      return NextResponse.json(
        { error: 'Administrador não encontrado' },
        { status: 403 }
      );
    }

    // Verificar se tem permissão para criar jogadores
    if (!adminData.permissions?.includes('players.create')) {
      return NextResponse.json(
        { error: 'Sem permissão para criar jogadores' },
        { status: 403 }
      );
    }

    const body: CreatePlayerRequest = await request.json();
    
    // Validação básica
    if (!body.email || !body.username || !body.password || !body.character?.name) {
      return NextResponse.json(
        { error: 'Dados obrigatórios faltando' },
        { status: 400 }
      );
    }

    // Validar email
    const emailRegex = /^\S+@\S+\.\S+$/;
    if (!emailRegex.test(body.email)) {
      return NextResponse.json(
        { error: 'Email inválido' },
        { status: 400 }
      );
    }

    // Validar username
    const usernameRegex = /^[a-zA-Z0-9_]+$/;
    if (!usernameRegex.test(body.username) || body.username.length < 3) {
      return NextResponse.json(
        { error: 'Username deve ter pelo menos 3 caracteres e conter apenas letras, números e underscore' },
        { status: 400 }
      );
    }

    // Validar senha
    if (body.password.length < 6) {
      return NextResponse.json(
        { error: 'Senha deve ter pelo menos 6 caracteres' },
        { status: 400 }
      );
    }

    // Validar valores numéricos
    if (body.level < 1 || body.level > 100) {
      return NextResponse.json(
        { error: 'Nível deve estar entre 1 e 100' },
        { status: 400 }
      );
    }

    if (body.experience < 0 || body.coins < 0 || body.gems < 0) {
      return NextResponse.json(
        { error: 'Valores não podem ser negativos' },
        { status: 400 }
      );
    }

    // Verificar se email já existe
    const { data: existingEmail } = await supabase
      .from('users')
      .select('id')
      .eq('email', body.email)
      .single();

    if (existingEmail) {
      return NextResponse.json(
        { error: 'Email já cadastrado' },
        { status: 409 }
      );
    }

    // Verificar se username já existe
    const { data: existingUsername } = await supabase
      .from('users')
      .select('id')
      .eq('username', body.username)
      .single();

    if (existingUsername) {
      return NextResponse.json(
        { error: 'Username já cadastrado' },
        { status: 409 }
      );
    }

    // Hash da senha (simulação - use bcrypt em produção)
    const passwordHash = await hashPassword(body.password);

    // Criar jogador
    const { data: newPlayer, error: playerError } = await supabase
      .from('users')
      .insert({
        email: body.email,
        username: body.username,
        nickname: body.nickname || body.username,
        password_hash: passwordHash,
        level: body.level,
        experience: body.experience,
        coins: body.coins,
        gems: body.gems,
        is_active: body.is_active,
        is_banned: false,
        role: 'player',
        permissions: []
      })
      .select()
      .single();

    if (playerError) {
      console.error('Erro ao criar jogador:', playerError);
      return NextResponse.json(
        { error: 'Erro ao criar jogador' },
        { status: 500 }
      );
    }

    // Calcular atributos do personagem
    const attributes = calculateCharacterAttributes(body.level);

    // Criar personagem
    const { data: newCharacter, error: characterError } = await supabase
      .from('characters')
      .insert({
        user_id: newPlayer.id,
        name: body.character.name,
        level: body.level,
        experience: body.experience,
        village: body.character.village,
        clan: body.character.clan || null,
        ...attributes
      })
      .select()
      .single();

    if (characterError) {
      console.error('Erro ao criar personagem:', characterError);
      // Em caso de erro no personagem, deletar o usuário criado
      await supabase.from('users').delete().eq('id', newPlayer.id);
      
      return NextResponse.json(
        { error: 'Erro ao criar personagem' },
        { status: 500 }
      );
    }

    // Criar inventário inicial
    const { error: inventoryError } = await supabase
      .from('inventory')
      .insert({
        user_id: newPlayer.id,
        items: [],
        capacity: 50
      });

    if (inventoryError) {
      console.error('Erro ao criar inventário:', inventoryError);
    }

    // Registrar atividade
    const { error: activityError } = await supabase
      .from('activity_logs')
      .insert({
        user_id: user.id,
        action: 'create_player',
        details: `Jogador ${body.username} criado`,
        target_type: 'user',
        target_id: newPlayer.id
      });

    if (activityError) {
      console.error('Erro ao registrar atividade:', activityError);
    }

    return NextResponse.json({
      success: true,
      player: {
        id: newPlayer.id,
        email: newPlayer.email,
        username: newPlayer.username,
        nickname: newPlayer.nickname,
        level: newPlayer.level,
        experience: newPlayer.experience,
        coins: newPlayer.coins,
        gems: newPlayer.gems,
        is_active: newPlayer.is_active
      },
      character: newCharacter
    });

  } catch (error) {
    console.error('Erro na API de criação de jogador:', error);
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}