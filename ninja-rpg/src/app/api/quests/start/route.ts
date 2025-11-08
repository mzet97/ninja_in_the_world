import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase-server';
import { QuestService } from '@/services/questService';

// POST /api/quests/start - Start a quest for the current user
export async function POST(request: NextRequest) {
  try {
    const questService = new QuestService();
    
    // Get authenticated user
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

  const { questId } = await request.json();
    
    if (!questId) {
      return NextResponse.json(
        { success: false, error: 'Quest ID is required' },
        { status: 400 }
      );
    }

    // Get character ID for the user
    const { data: character } = await supabase
      .from('characters')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!character) {
      return NextResponse.json(
        { success: false, error: 'Character not found' },
        { status: 404 }
      );
    }

    // Start the quest
    const result = await questService.startQuest({
      quest_id: questId,
      character_id: character.id
    });

    if (!result.success) {
      return NextResponse.json(
        { success: false, error: result.error },
        { status: 400 }
      );
    }
    
    return NextResponse.json({
        success: true,
        data: result.user_quest
      });
  } catch (error) {
    console.error('Error starting quest:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to start quest',
        detail: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// GET /api/quests/start - Get user's active quests
export async function GET(request: NextRequest) {
  try {
    const questService = new QuestService();
    
    // Get authenticated user
    const supabase = await createSupabaseServerClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get character ID for the user
    const { data: character } = await supabase
      .from('characters')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!character) {
      return NextResponse.json(
        { success: false, error: 'Character not found' },
        { status: 404 }
      );
    }

    const activeQuests = await questService.getActiveQuests(user.id, character.id);
    
    return NextResponse.json({
      success: true,
      data: activeQuests
    });
  } catch (error) {
    console.error('Error fetching active quests:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch active quests',
        detail: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}