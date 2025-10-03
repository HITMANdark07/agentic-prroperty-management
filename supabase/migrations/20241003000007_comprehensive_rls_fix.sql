-- COMPREHENSIVE RLS FIX - Single migration to fix all recursion issues
-- This migration drops ALL existing policies and recreates them properly

-- =============================================================================
-- DROP ALL EXISTING POLICIES TO AVOID CONFLICTS
-- =============================================================================

-- PEOPLE POLICIES
DROP POLICY IF EXISTS "Users can read own profile" ON people;
DROP POLICY IF EXISTS "Users can update own profile" ON people;
DROP POLICY IF EXISTS "Users can insert own profile" ON people;
DROP POLICY IF EXISTS "Admins can read all people" ON people;
DROP POLICY IF EXISTS "Agent can read all people" ON people;

-- USERS POLICIES
DROP POLICY IF EXISTS "Users can read own user record" ON users;
DROP POLICY IF EXISTS "Users can insert own user record" ON users;

-- PROPERTIES POLICIES
DROP POLICY IF EXISTS "Users can read accessible properties" ON properties;
DROP POLICY IF EXISTS "Admins can manage assigned properties" ON properties;
DROP POLICY IF EXISTS "Agent can manage all properties" ON properties;
DROP POLICY IF EXISTS "System can insert properties" ON properties;

-- UNITS POLICIES
DROP POLICY IF EXISTS "Users can read accessible units" ON units;
DROP POLICY IF EXISTS "Admins can manage assigned units" ON units;
DROP POLICY IF EXISTS "Agent can manage all units" ON units;
DROP POLICY IF EXISTS "System can insert units" ON units;

-- THREADS POLICIES
DROP POLICY IF EXISTS "Users can read participating threads" ON threads;
DROP POLICY IF EXISTS "Users can create threads for accessible properties" ON threads;
DROP POLICY IF EXISTS "Agent can manage all threads" ON threads;
DROP POLICY IF EXISTS "System can insert threads" ON threads;

-- THREAD_PARTICIPANTS POLICIES
DROP POLICY IF EXISTS "Users can read thread participants" ON thread_participants;
DROP POLICY IF EXISTS "Users can join accessible threads" ON thread_participants;
DROP POLICY IF EXISTS "Agent can manage thread participants" ON thread_participants;
DROP POLICY IF EXISTS "System can insert thread participants" ON thread_participants;

-- MESSAGES POLICIES
DROP POLICY IF EXISTS "Users can read thread messages" ON messages;
DROP POLICY IF EXISTS "Users can send messages to participating threads" ON messages;
DROP POLICY IF EXISTS "Users can update own messages" ON messages;
DROP POLICY IF EXISTS "Agent can manage all messages" ON messages;
DROP POLICY IF EXISTS "System can insert messages" ON messages;

-- ISSUES POLICIES
DROP POLICY IF EXISTS "Users can read accessible issues" ON issues;
DROP POLICY IF EXISTS "Users can create issues for accessible properties" ON issues;
DROP POLICY IF EXISTS "Admins can update assigned issues" ON issues;
DROP POLICY IF EXISTS "Agent can manage all issues" ON issues;
DROP POLICY IF EXISTS "System can insert issues" ON issues;

-- JOBS POLICIES
DROP POLICY IF EXISTS "Contractors can read assigned jobs" ON jobs;
DROP POLICY IF EXISTS "Contractors can update assigned jobs" ON jobs;
DROP POLICY IF EXISTS "Users can read accessible jobs" ON jobs;
DROP POLICY IF EXISTS "Admins can manage assigned jobs" ON jobs;
DROP POLICY IF EXISTS "Agent can manage all jobs" ON jobs;
DROP POLICY IF EXISTS "System can insert jobs" ON jobs;

-- CONTRACTORS POLICIES
DROP POLICY IF EXISTS "Contractors can read own record" ON contractors;
DROP POLICY IF EXISTS "Contractors can update own record" ON contractors;
DROP POLICY IF EXISTS "Admins can read all contractors" ON contractors;
DROP POLICY IF EXISTS "Agent can manage all contractors" ON contractors;
DROP POLICY IF EXISTS "System can insert contractors" ON contractors;

-- ROLE_ASSIGNMENTS POLICIES
DROP POLICY IF EXISTS "Users can read own role assignments" ON role_assignments;
DROP POLICY IF EXISTS "Admins can manage role assignments" ON role_assignments;
DROP POLICY IF EXISTS "Agent can manage all role assignments" ON role_assignments;
DROP POLICY IF EXISTS "System can insert role assignments" ON role_assignments;

-- MEMORY_EPISODES POLICIES
DROP POLICY IF EXISTS "Users can read accessible memory episodes" ON memory_episodes;
DROP POLICY IF EXISTS "Agent can manage memory episodes" ON memory_episodes;
DROP POLICY IF EXISTS "System can insert memory episodes" ON memory_episodes;

-- AUDIT_LOG POLICIES
DROP POLICY IF EXISTS "Users can read accessible audit logs" ON audit_log;
DROP POLICY IF EXISTS "System can insert audit logs" ON audit_log;

-- REQUEST_LOG POLICIES
DROP POLICY IF EXISTS "System can manage request logs" ON request_log;
DROP POLICY IF EXISTS "Users can read own request logs" ON request_log;

-- =============================================================================
-- RECREATE ALL POLICIES WITH SIMPLIFIED LOGIC (NO RECURSION)
-- =============================================================================

-- PEOPLE POLICIES
CREATE POLICY "Users can read own profile" ON people
    FOR SELECT USING (id = public.person_id());

CREATE POLICY "Users can update own profile" ON people
    FOR UPDATE USING (id = public.person_id());

CREATE POLICY "Users can insert own profile" ON people
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Admins can read all people" ON people
    FOR SELECT USING (public.user_role() = 'admin');

CREATE POLICY "Agent can read all people" ON people
    FOR SELECT USING (public.user_role() = 'agent');

-- USERS POLICIES
CREATE POLICY "Users can read own user record" ON users
    FOR SELECT USING (person_id = public.person_id());

CREATE POLICY "Users can insert own user record" ON users
    FOR INSERT WITH CHECK (true);

-- PROPERTIES POLICIES
CREATE POLICY "Users can read properties" ON properties
    FOR SELECT USING (true);

CREATE POLICY "Admins can manage properties" ON properties
    FOR ALL USING (public.user_role() = 'admin');

CREATE POLICY "Agent can manage all properties" ON properties
    FOR ALL USING (public.user_role() = 'agent');

CREATE POLICY "System can insert properties" ON properties
    FOR INSERT WITH CHECK (true);

-- UNITS POLICIES
CREATE POLICY "Users can read units" ON units
    FOR SELECT USING (true);

CREATE POLICY "Admins can manage units" ON units
    FOR ALL USING (public.user_role() = 'admin');

CREATE POLICY "Agent can manage all units" ON units
    FOR ALL USING (public.user_role() = 'agent');

CREATE POLICY "System can insert units" ON units
    FOR INSERT WITH CHECK (true);

-- THREADS POLICIES
CREATE POLICY "Users can read threads" ON threads
    FOR SELECT USING (true);

CREATE POLICY "Users can create threads" ON threads
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Agent can manage all threads" ON threads
    FOR ALL USING (public.user_role() = 'agent');

CREATE POLICY "System can insert threads" ON threads
    FOR INSERT WITH CHECK (true);

-- THREAD_PARTICIPANTS POLICIES
CREATE POLICY "Users can read thread participants" ON thread_participants
    FOR SELECT USING (person_id = public.person_id());

CREATE POLICY "Users can join threads" ON thread_participants
    FOR INSERT WITH CHECK (person_id = public.person_id());

CREATE POLICY "Agent can manage thread participants" ON thread_participants
    FOR ALL USING (public.user_role() = 'agent');

CREATE POLICY "System can insert thread participants" ON thread_participants
    FOR INSERT WITH CHECK (true);

-- MESSAGES POLICIES
CREATE POLICY "Users can read messages" ON messages
    FOR SELECT USING (sender_id = public.person_id());

CREATE POLICY "Users can send messages" ON messages
    FOR INSERT WITH CHECK (sender_id = public.person_id());

CREATE POLICY "Users can update own messages" ON messages
    FOR UPDATE USING (sender_id = public.person_id());

CREATE POLICY "Agent can manage all messages" ON messages
    FOR ALL USING (public.user_role() = 'agent');

CREATE POLICY "System can insert messages" ON messages
    FOR INSERT WITH CHECK (true);

-- ISSUES POLICIES
CREATE POLICY "Users can read issues" ON issues
    FOR SELECT USING (opened_by_person_id = public.person_id());

CREATE POLICY "Users can create issues" ON issues
    FOR INSERT WITH CHECK (opened_by_person_id = public.person_id());

CREATE POLICY "Admins can update issues" ON issues
    FOR UPDATE USING (public.user_role() = 'admin');

CREATE POLICY "Agent can manage all issues" ON issues
    FOR ALL USING (public.user_role() = 'agent');

CREATE POLICY "System can insert issues" ON issues
    FOR INSERT WITH CHECK (true);

-- JOBS POLICIES
CREATE POLICY "Contractors can read assigned jobs" ON jobs
    FOR SELECT USING (contractor_id = public.person_id());

CREATE POLICY "Contractors can update assigned jobs" ON jobs
    FOR UPDATE USING (contractor_id = public.person_id());

CREATE POLICY "Users can read jobs" ON jobs
    FOR SELECT USING (true);

CREATE POLICY "Admins can manage jobs" ON jobs
    FOR ALL USING (public.user_role() = 'admin');

CREATE POLICY "Agent can manage all jobs" ON jobs
    FOR ALL USING (public.user_role() = 'agent');

CREATE POLICY "System can insert jobs" ON jobs
    FOR INSERT WITH CHECK (true);

-- CONTRACTORS POLICIES
CREATE POLICY "Contractors can read own record" ON contractors
    FOR SELECT USING (person_id = public.person_id());

CREATE POLICY "Contractors can update own record" ON contractors
    FOR UPDATE USING (person_id = public.person_id());

CREATE POLICY "Admins can read all contractors" ON contractors
    FOR SELECT USING (public.user_role() = 'admin');

CREATE POLICY "Agent can manage all contractors" ON contractors
    FOR ALL USING (public.user_role() = 'agent');

CREATE POLICY "System can insert contractors" ON contractors
    FOR INSERT WITH CHECK (true);

-- ROLE_ASSIGNMENTS POLICIES
CREATE POLICY "Users can read own role assignments" ON role_assignments
    FOR SELECT USING (person_id = public.person_id());

CREATE POLICY "Admins can manage role assignments" ON role_assignments
    FOR ALL USING (public.user_role() = 'admin');

CREATE POLICY "Agent can manage all role assignments" ON role_assignments
    FOR ALL USING (public.user_role() = 'agent');

CREATE POLICY "System can insert role assignments" ON role_assignments
    FOR INSERT WITH CHECK (true);

-- MEMORY_EPISODES POLICIES
CREATE POLICY "Users can read memory episodes" ON memory_episodes
    FOR SELECT USING (true);

CREATE POLICY "Agent can manage memory episodes" ON memory_episodes
    FOR ALL USING (public.user_role() = 'agent');

CREATE POLICY "System can insert memory episodes" ON memory_episodes
    FOR INSERT WITH CHECK (true);

-- AUDIT_LOG POLICIES
CREATE POLICY "Users can read audit logs" ON audit_log
    FOR SELECT USING (actor = public.person_id());

CREATE POLICY "System can insert audit logs" ON audit_log
    FOR INSERT WITH CHECK (true);

-- REQUEST_LOG POLICIES
CREATE POLICY "System can manage request logs" ON request_log
    FOR ALL USING (true);

CREATE POLICY "Users can read own request logs" ON request_log
    FOR SELECT USING (true);
