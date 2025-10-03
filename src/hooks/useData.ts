import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/contexts/auth-context';


export function useThreads() {
  const [threads, setThreads] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    fetchThreads();
  }, [user]);

  const fetchThreads = async () => {
    try {
      setLoading(true);
      setError(null);

      const { data, error } = await supabase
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

      if (error) throw error;

      // Transform the data to include last message and unread count
      const transformedThreads = data.map(thread => {
        const lastMessage = thread.messages?.[thread.messages.length - 1];
        const unreadCount = thread.messages?.filter((msg:any) => 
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

      setThreads(transformedThreads);
    } catch (err) {
      console.error('Error fetching threads:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch threads');
    } finally {
      setLoading(false);
    }
  };

  const createThread = async (propertyId: string, scope = 'house') => {
    try {
      const { data: thread, error } = await supabase
        .from('threads')
        .insert({
          property_id: propertyId,
          scope,
        })
        .select()
        .single();

      if (error) throw error;

      // Add the current user as a participant
      await supabase
        .from('thread_participants')
        .insert({
          thread_id: thread.id,
          person_id: user?.id,
        });

      await fetchThreads(); // Refresh the list
      return thread;
    } catch (err) {
      console.error('Error creating thread:', err);
      throw err;
    }
  };

  return { threads, loading, error, fetchThreads, createThread };
}

export function useMessages(threadId: string | null) {
  const [messages, setMessages] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!threadId) {
      setMessages([]);
      return;
    }

    fetchMessages();
  }, [threadId]);

  const fetchMessages = async () => {
    try {
      setLoading(true);
      setError(null);

      const { data, error } = await supabase
        .from('messages')
        .select(`
          *,
          people:people!messages_sender_id_fkey(name, role)
        `)
        .eq('thread_id', threadId)
        .order('created_at', { ascending: true });

      if (error) throw error;
      setMessages(data || []);
    } catch (err) {
      console.error('Error fetching messages:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch messages');
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async (body: string, senderType: string, jsonStruct?: any) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('messages')
        .insert({
          thread_id: threadId,
          sender_type: senderType,
          sender_id: user.id,
          body,
          json_struct: jsonStruct,
        })
        .select(`
          *,
          people:people!messages_sender_id_fkey(name, role)
        `)
        .single();

      if (error) throw error;

      setMessages(prev => [...prev, data]);
      return data;
    } catch (err) {
      console.error('Error sending message:', err);
      throw err;
    }
  };

  return { messages, loading, error, fetchMessages, sendMessage };
}

export function useIssues(propertyId?: string) {
  const [issues, setIssues] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    fetchIssues();
  }, [user, propertyId]);

  const fetchIssues = async () => {
    try {
      setLoading(true);
      setError(null);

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

      const { data, error } = await query;

      if (error) throw error;
      setIssues(data || []);
    } catch (err) {
      console.error('Error fetching issues:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch issues');
    } finally {
      setLoading(false);
    }
  };

  const createIssue = async (issueData: {
    property_id: string;
    unit_id?: string;
    category: string;
    severity: string;
    description: string;
  }) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      const { data, error } = await supabase
        .from('issues')
        .insert({
          ...issueData,
          opened_by_person_id: user.id,
          status: 'open',
        })
        .select(`
          *,
          properties:properties!issues_property_id_fkey(name, address),
          units:units!issues_unit_id_fkey(label),
          people:people!issues_opened_by_person_id_fkey(name, role)
        `)
        .single();

      if (error) throw error;

      await fetchIssues(); // Refresh the list
      return data;
    } catch (err) {
      console.error('Error creating issue:', err);
      throw err;
    }
  };

  const updateIssue = async (issueId: string, updates: { status?: string; resolved_at?: string }) => {
    try {
      const { data, error } = await supabase
        .from('issues')
        .update(updates)
        .eq('id', issueId)
        .select()
        .single();

      if (error) throw error;

      await fetchIssues(); // Refresh the list
      return data;
    } catch (err) {
      console.error('Error updating issue:', err);
      throw err;
    }
  };

  return { issues, loading, error, fetchIssues, createIssue, updateIssue };
}

export function useJobs(contractorId?: string) {
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    fetchJobs();
  }, [user, contractorId]);

  const fetchJobs = async () => {
    try {
      setLoading(true);
      setError(null);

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

      const { data, error } = await query;

      if (error) throw error;
      setJobs(data || []);
    } catch (err) {
      console.error('Error fetching jobs:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch jobs');
    } finally {
      setLoading(false);
    }
  };

  const updateJob = async (jobId: string, updates: { status?: string; evidence?: any }) => {
    try {
      const { data, error } = await supabase
        .from('jobs')
        .update(updates)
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

      if (error) throw error;

      // If job is completed, update the related issue
      if (updates.status === 'completed') {
        await supabase
          .from('issues')
          .update({ 
            status: 'resolved',
            resolved_at: new Date().toISOString(),
          })
          .eq('id', data.issue_id);
      }

      await fetchJobs(); // Refresh the list
      return data;
    } catch (err) {
      console.error('Error updating job:', err);
      throw err;
    }
  };

  return { jobs, loading, error, fetchJobs, updateJob };
}
