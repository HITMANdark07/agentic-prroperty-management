import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase';

export async function GET(request: NextRequest) {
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

    // Fetch threads that the user participates in
    const { data: threads, error } = await supabase
      .from('threads')
      .select(`
        *,
        properties:properties!threads_property_id_fkey(name, address),
        thread_participants(
          people:people!thread_participants_person_id_fkey(name, role)
        ),
        messages:messages(
          id,
          body,
          sender_type,
          created_at,
          people:people!messages_sender_id_fkey(name)
        )
      `)
      .order('updated_at', { ascending: false });

    if (error) {
      console.error('Error fetching threads:', error);
      return NextResponse.json({ error: 'Failed to fetch threads' }, { status: 500 });
    }

    // Transform the data to include last message and unread count
      const transformedThreads = threads.map((thread: any) => {
      const lastMessage = thread.messages?.[thread.messages.length - 1];
        const unreadCount = thread.messages?.filter((msg: any) =>
        msg.sender_type !== 'agent' && 
        msg.created_at > new Date(Date.now() - 24 * 60 * 60 * 1000) // Last 24 hours
      ).length || 0;

      return {
        ...thread,
        lastMessage: lastMessage ? {
          body: lastMessage.body,
          sender: lastMessage.people?.name || 'System',
          created_at: lastMessage.created_at,
        } : null,
        unreadCount,
      };
    });

    return NextResponse.json({ threads: transformedThreads }, { status: 200 });
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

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
    const { property_id, scope = 'house' } = body;

    if (!property_id) {
      return NextResponse.json({ error: 'property_id is required' }, { status: 400 });
    }

    // Create the thread
    const { data: thread, error: threadError } = await supabase
      .from('threads')
      .insert({
        property_id,
        scope,
      })
      .select()
      .single();

    if (threadError) {
      console.error('Error creating thread:', threadError);
      return NextResponse.json({ error: 'Failed to create thread' }, { status: 500 });
    }

    // Add the current user as a participant
    const { error: participantError } = await supabase
      .from('thread_participants')
      .insert({
        thread_id: thread.id,
        person_id: user.id,
      });

    if (participantError) {
      console.error('Error adding participant:', participantError);
      return NextResponse.json({ error: 'Failed to add participant' }, { status: 500 });
    }

    return NextResponse.json({ thread }, { status: 201 });
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
