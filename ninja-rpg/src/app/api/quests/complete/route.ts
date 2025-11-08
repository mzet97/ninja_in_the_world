import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase-server';
import { QuestService } from '@/services/questService';

// POST /api/quests/complete - Complete a quest for the current user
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

    const { userQuestId } = await request.json();
    
    if (!userQuestId) {
      return NextResponse.json(
        { success: false, error: 'User quest ID is required' },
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

    // Get the quest ID from user quest
    const { data: userQuest } = await supabase
      .from('user_quests')
      .select('quest_id')
      .eq('id', userQuestId)
      .eq('user_id', user.id)
      .single();

    if (!userQuest) {
      return NextResponse.json(
        { success: false, error: 'Quest not found' },
        { status: 404 }
      );
    }

    // Complete the quest
    const result = await questService.completeQuest({
      quest_id: userQuest.quest_id,
      character_id: character.id
    });
    
    return NextResponse.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Error completing quest:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to complete quest',
        detail: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}