import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase-server';
import { QuestService } from '@/services/questService';

// POST /api/quests/abandon - Abandon a quest for the current user
export async function POST(request: NextRequest) {
  try {
    const supabase = await createSupabaseServerClient();
    const questService = new QuestService();
    
    // Get authenticated user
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

    // Fail the quest (abandon)
    const success = await questService.failQuest(userQuest.quest_id, character.id);
    
    return NextResponse.json({
      success,
      message: success ? 'Quest abandoned successfully' : 'Failed to abandon quest'
    });
  } catch (error) {
    console.error('Error abandoning quest:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to abandon quest',
        detail: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}