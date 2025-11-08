import { NextRequest, NextResponse } from 'next/server';
import { createSupabaseServerClient } from '@/lib/supabase-server';
import { QuestService } from '@/services/questService';

// POST /api/quests/update-progress - Update quest progress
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

    const { userQuestId, objectiveId, progress } = await request.json();
    
    if (!userQuestId || !objectiveId || progress === undefined) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // Update quest progress
    const result = await questService.updateQuestProgress({
      quest_id: userQuestId,
      objective_type: objectiveId,
      progress_amount: progress
    });
    
    return NextResponse.json({
      success: true,
      data: result
    });
  } catch (error) {
    console.error('Error updating quest progress:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to update quest progress',
        detail: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}