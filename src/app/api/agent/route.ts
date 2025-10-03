import { NextRequest, NextResponse } from 'next/server';
import { AgentService } from '@/lib/agent';
import { createClient } from '@/lib/supabase';

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
    
    // Get the current user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { message, thread_id } = body;

    if (!message || !thread_id) {
      return NextResponse.json({ 
        error: 'message and thread_id are required' 
      }, { status: 400 });
    }

    // Process the message with the agent
    const agentService = new AgentService();
    const result = await agentService.processMessage(message, thread_id);

    return NextResponse.json({ 
      success: true, 
      result: {
        nextAction: result.nextAction,
        currentIssue: result.currentIssue,
        proposedSlots: result.proposedSlots,
      }
    }, { status: 200 });

  } catch (error) {
    console.error('Agent API Error:', error);
    return NextResponse.json({ 
      error: 'Failed to process message with agent' 
    }, { status: 500 });
  }
}
