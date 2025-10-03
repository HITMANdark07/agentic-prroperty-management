import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase';
import { z } from 'zod';

const IssueSchema = z.object({
  property_id: z.string().uuid(),
  unit_id: z.string().uuid().optional(),
  category: z.enum(['plumbing', 'electrical', 'hvac', 'appliance', 'general']),
  severity: z.enum(['low', 'medium', 'high', 'emergency']),
  description: z.string().min(1).max(1000),
});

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

    // Parse and validate the request body
    const body = await request.json();
    const validatedData = IssueSchema.parse(body);

    // Create the issue
    const { data: issue, error } = await supabase
      .from('issues')
      .insert({
        property_id: validatedData.property_id,
        unit_id: validatedData.unit_id,
        opened_by_person_id: user.id,
        category: validatedData.category,
        severity: validatedData.severity,
        description: validatedData.description,
        status: 'open',
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating issue:', error);
      return NextResponse.json({ error: 'Failed to create issue' }, { status: 500 });
    }

    // Log the action in audit log
    await supabase
      .from('audit_log')
      .insert({
        actor: user.id,
        action: 'CREATE',
        entity_type: 'issue',
        entity_id: issue.id,
        after: { status: 'open', severity: validatedData.severity },
      });

    return NextResponse.json({ issue }, { status: 201 });
  } catch (error) {
    console.error('API Error:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid request data', details: error.errors }, { status: 400 });
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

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

    const { searchParams } = new URL(request.url);
    const propertyId = searchParams.get('property_id');
    const status = searchParams.get('status');

    let query = supabase
      .from('issues')
      .select(`
        *,
        properties:properties!issues_property_id_fkey(name, address),
        units:units!issues_unit_id_fkey(label),
        people:people!issues_opened_by_person_id_fkey(name, role),
        jobs:jobs(
          id,
          contractor_id,
          status,
          slot_start,
          slot_end,
          people:people!jobs_contractor_id_fkey(name)
        )
      `)
      .order('created_at', { ascending: false });

    if (propertyId) {
      query = query.eq('property_id', propertyId);
    }

    if (status) {
      query = query.eq('status', status);
    }

    const { data: issues, error } = await query;

    if (error) {
      console.error('Error fetching issues:', error);
      return NextResponse.json({ error: 'Failed to fetch issues' }, { status: 500 });
    }

    return NextResponse.json({ issues }, { status: 200 });
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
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

    const { searchParams } = new URL(request.url);
    const issueId = searchParams.get('id');

    if (!issueId) {
      return NextResponse.json({ error: 'issue id is required' }, { status: 400 });
    }

    const body = await request.json();
    const { status, resolved_at } = body;

    // Get the current issue for audit log
    const { data: currentIssue } = await supabase
      .from('issues')
      .select('status')
      .eq('id', issueId)
      .single();

    // Update the issue
    const { data: issue, error } = await supabase
      .from('issues')
      .update({
        status,
        resolved_at: status === 'resolved' ? new Date().toISOString() : resolved_at,
      })
      .eq('id', issueId)
      .select()
      .single();

    if (error) {
      console.error('Error updating issue:', error);
      return NextResponse.json({ error: 'Failed to update issue' }, { status: 500 });
    }

    // Log the action in audit log
    await supabase
      .from('audit_log')
      .insert({
        actor: user.id,
        action: 'UPDATE',
        entity_type: 'issue',
        entity_id: issueId,
        before: { status: currentIssue?.status },
        after: { status },
      });

    return NextResponse.json({ issue }, { status: 200 });
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
