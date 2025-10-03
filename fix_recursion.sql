-- Quick fix for RLS recursion issues
-- Run this in Supabase SQL Editor

-- Drop problematic policies
DROP POLICY IF EXISTS "Users can read thread participants" ON thread_participants;
DROP POLICY IF EXISTS "Users can join accessible threads" ON thread_participants;
DROP POLICY IF EXISTS "Users can read participating threads" ON threads;
DROP POLICY IF EXISTS "Users can create threads for accessible properties" ON threads;
DROP POLICY IF EXISTS "Users can read thread messages" ON messages;
DROP POLICY IF EXISTS "Users can send messages to participating threads" ON messages;

-- Create simplified policies without recursion
CREATE POLICY "Users can read thread participants" ON thread_participants
    FOR SELECT USING (person_id = public.person_id());

CREATE POLICY "Users can join threads" ON thread_participants
    FOR INSERT WITH CHECK (person_id = public.person_id());

CREATE POLICY "Users can read threads" ON threads
    FOR SELECT USING (true);

CREATE POLICY "Users can create threads" ON threads
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can read messages" ON messages
    FOR SELECT USING (sender_id = public.person_id());

CREATE POLICY "Users can send messages" ON messages
    FOR INSERT WITH CHECK (sender_id = public.person_id());
