import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase';
import { z } from 'zod';

const JobUpdateSchema = z.object({
  status: z.enum(['scheduled', 'on_the_way', 'on_site', 'completed', 'cancelled']),
  evidence: z.record(z.unknown()).optional(),
});

const JobCreateSchema = z.object({
  issue_id: z.string().uuid(),
  contractor_id: z.string().uuid(),
  slot_start: z.string().datetime(),
  slot_end: z.string().datetime(),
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
    const validatedData = JobCreateSchema.parse(body);

    // Create the job
    const { data: job, error } = await supabase
      .from('jobs')
      .insert({
        issue_id: validatedData.issue_id,
        contractor_id: validatedData.contractor_id,
        slot_start: validatedData.slot_start,
        slot_end: validatedData.slot_end,
        status: 'scheduled',
      })
      .select(`
        *,
        issues:issues!jobs_issue_id_fkey(
          id,
          description,
          properties:properties!issues_property_id_fkey(name, address)
        ),
        people:people!jobs_contractor_id_fkey(name, role)
      `)
      .single();

    if (error) {
      console.error('Error creating job:', error);
      return NextResponse.json({ error: 'Failed to create job' }, { status: 500 });
    }

    // Log the action in audit log
    await supabase
      .from('audit_log')
      .insert({
        actor: user.id,
        action: 'CREATE',
        entity_type: 'job',
        entity_id: job.id,
        after: { status: 'scheduled', contractor_id: validatedData.contractor_id },
      });

    return NextResponse.json({ job }, { status: 201 });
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
    const contractorId = searchParams.get('contractor_id');
    const status = searchParams.get('status');

    let query = supabase
      .from('jobs')
      .select(`
        *,
        issues:issues!jobs_issue_id_fkey(
          id,
          description,
          category,
          severity,
          status,
          properties:properties!issues_property_id_fkey(name, address),
          units:units!issues_unit_id_fkey(label)
        ),
        people:people!jobs_contractor_id_fkey(name, role)
      `)
      .order('created_at', { ascending: false });

    if (contractorId) {
      query = query.eq('contractor_id', contractorId);
    }

    if (status) {
      query = query.eq('status', status);
    }

    const { data: jobs, error } = await query;

    if (error) {
      console.error('Error fetching jobs:', error);
      return NextResponse.json({ error: 'Failed to fetch jobs' }, { status: 500 });
    }

    return NextResponse.json({ jobs }, { status: 200 });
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
    const jobId = searchParams.get('id');

    if (!jobId) {
      return NextResponse.json({ error: 'job id is required' }, { status: 400 });
    }

    // Parse and validate the request body
    const body = await request.json();
    const validatedData = JobUpdateSchema.parse(body);

    // Get the current job for audit log
    const { data: currentJob } = await supabase
      .from('jobs')
      .select('status, contractor_id')
      .eq('id', jobId)
      .single();

    // Update the job
    const { data: job, error } = await supabase
      .from('jobs')
      .update({
        status: validatedData.status,
        evidence: validatedData.evidence,
      })
      .eq('id', jobId)
      .select(`
        *,
        issues:issues!jobs_issue_id_fkey(
          id,
          description,
          properties:properties!issues_property_id_fkey(name, address)
        ),
        people:people!jobs_contractor_id_fkey(name, role)
      `)
      .single();

    if (error) {
      console.error('Error updating job:', error);
      return NextResponse.json({ error: 'Failed to update job' }, { status: 500 });
    }

    // Log the action in audit log
    await supabase
      .from('audit_log')
      .insert({
        actor: user.id,
        action: 'UPDATE',
        entity_type: 'job',
        entity_id: jobId,
        before: { status: currentJob?.status },
        after: { status: validatedData.status },
      });

    // If job is completed, update the related issue
    if (validatedData.status === 'completed') {
      await supabase
        .from('issues')
        .update({ 
          status: 'resolved',
          resolved_at: new Date().toISOString(),
        })
        .eq('id', job.issue_id);
    }

    return NextResponse.json({ job }, { status: 200 });
  } catch (error) {
    console.error('API Error:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid request data', details: error.errors }, { status: 400 });
    }
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
