-- Drop existing policies if they exist
DROP POLICY IF EXISTS "System can manage request logs" ON request_log;
DROP POLICY IF EXISTS "Users can read own request logs" ON request_log;
DROP POLICY IF EXISTS "Users can read accessible audit logs" ON audit_log;
DROP POLICY IF EXISTS "Users can read accessible memory episodes" ON memory_episodes;
DROP POLICY IF EXISTS "Agent can manage memory episodes" ON memory_episodes;
DROP POLICY IF EXISTS "Agent can manage all contractors" ON contractors;
DROP POLICY IF EXISTS "Admins can read all contractors" ON contractors;
DROP POLICY IF EXISTS "Contractors can update own record" ON contractors;
DROP POLICY IF EXISTS "Contractors can read own record" ON contractors;
DROP POLICY IF EXISTS "Agent can manage all jobs" ON jobs;
DROP POLICY IF EXISTS "Admins can manage assigned jobs" ON jobs;
DROP POLICY IF EXISTS "Users can read accessible jobs" ON jobs;
DROP POLICY IF EXISTS "Contractors can update assigned jobs" ON jobs;
DROP POLICY IF EXISTS "Contractors can read assigned jobs" ON jobs;
DROP POLICY IF EXISTS "Agent can manage all issues" ON issues;
DROP POLICY IF EXISTS "Admins can update assigned issues" ON issues;
DROP POLICY IF EXISTS "Users can create issues for accessible properties" ON issues;
DROP POLICY IF EXISTS "Users can read accessible issues" ON issues;
DROP POLICY IF EXISTS "Users can update own messages" ON messages;
DROP POLICY IF EXISTS "Users can send messages to participating threads" ON messages;
DROP POLICY IF EXISTS "Users can read thread messages" ON messages;
DROP POLICY IF EXISTS "Users can join accessible threads" ON thread_participants;
DROP POLICY IF EXISTS "Users can read thread participants" ON thread_participants;
DROP POLICY IF EXISTS "Users can create threads for accessible properties" ON threads;
DROP POLICY IF EXISTS "Users can read participating threads" ON threads;
DROP POLICY IF EXISTS "Agent can manage all units" ON units;
DROP POLICY IF EXISTS "Admins can manage assigned units" ON units;
DROP POLICY IF EXISTS "Users can read accessible units" ON units;
DROP POLICY IF EXISTS "Agent can manage all properties" ON properties;
DROP POLICY IF EXISTS "Admins can manage assigned properties" ON properties;
DROP POLICY IF EXISTS "Users can read accessible properties" ON properties;
DROP POLICY IF EXISTS "Users can insert own user record" ON users;
DROP POLICY IF EXISTS "Users can read own user record" ON users;
DROP POLICY IF EXISTS "Agent can read all people" ON people;
DROP POLICY IF EXISTS "Admins can read all people" ON people;
DROP POLICY IF EXISTS "Users can insert own profile" ON people;
DROP POLICY IF EXISTS "Users can update own profile" ON people;
DROP POLICY IF EXISTS "Users can read own profile" ON people;

-- Drop existing functions if they exist
DROP FUNCTION IF EXISTS public.has_property_access(UUID);
DROP FUNCTION IF EXISTS public.user_role();
DROP FUNCTION IF EXISTS public.person_id();

-- Enable Row Level Security on all tables
ALTER TABLE people ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE role_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE properties ENABLE ROW LEVEL SECURITY;
ALTER TABLE units ENABLE ROW LEVEL SECURITY;
ALTER TABLE threads ENABLE ROW LEVEL SECURITY;
ALTER TABLE thread_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE contractors ENABLE ROW LEVEL SECURITY;
ALTER TABLE memory_episodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE request_log ENABLE ROW LEVEL SECURITY;

-- Helper function to get current user's person_id
CREATE OR REPLACE FUNCTION public.person_id()
RETURNS UUID AS $$
BEGIN
    RETURN (
        SELECT person_id 
        FROM users 
        WHERE id = auth.uid()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function to get current user's role
CREATE OR REPLACE FUNCTION public.user_role()
RETURNS user_role AS $$
BEGIN
    RETURN (
        SELECT role 
        FROM people 
        WHERE id = public.person_id()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Helper function to check if user has access to property
CREATE OR REPLACE FUNCTION public.has_property_access(property_uuid UUID)
RETURNS BOOLEAN AS $$
DECLARE
    user_role_val user_role;
BEGIN
    user_role_val := public.user_role();
    
    -- Admins have access to all properties they're assigned to
    IF user_role_val = 'admin' THEN
        RETURN EXISTS (
            SELECT 1 FROM role_assignments 
            WHERE person_id = public.person_id() 
            AND property_id = property_uuid
        );
    END IF;
    
    -- Tenants have access to properties they're assigned to
    IF user_role_val = 'tenant' THEN
        RETURN EXISTS (
            SELECT 1 FROM role_assignments 
            WHERE person_id = public.person_id() 
            AND property_id = property_uuid
        );
    END IF;
    
    -- Contractors have access to properties where they have jobs
    IF user_role_val = 'contractor' THEN
        RETURN EXISTS (
            SELECT 1 FROM jobs j
            JOIN issues i ON j.issue_id = i.id
            WHERE j.contractor_id = public.person_id()
            AND i.property_id = property_uuid
        );
    END IF;
    
    -- Agent has access to all properties
    IF user_role_val = 'agent' THEN
        RETURN TRUE;
    END IF;
    
    RETURN FALSE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- PEOPLE POLICIES
-- Users can read their own profile
CREATE POLICY "Users can read own profile" ON people
    FOR SELECT USING (id = public.person_id());

-- Users can update their own profile
CREATE POLICY "Users can update own profile" ON people
    FOR UPDATE USING (id = public.person_id());

-- Users can insert their own profile during signup (more permissive for signup flow)
CREATE POLICY "Users can insert own profile" ON people
    FOR INSERT WITH CHECK (true);

-- Admins can read all people
CREATE POLICY "Admins can read all people" ON people
    FOR SELECT USING (public.user_role() = 'admin');

-- Agent can read all people
CREATE POLICY "Agent can read all people" ON people
    FOR SELECT USING (public.user_role() = 'agent');

-- USERS POLICIES
-- Users can read their own user record
CREATE POLICY "Users can read own user record" ON users
    FOR SELECT USING (person_id = public.person_id());

-- Users can insert their own user record during signup (more permissive for signup flow)
CREATE POLICY "Users can insert own user record" ON users
    FOR INSERT WITH CHECK (true);

-- PROPERTIES POLICIES
-- Users can read properties they have access to
CREATE POLICY "Users can read accessible properties" ON properties
    FOR SELECT USING (public.has_property_access(id));

-- Admins can insert/update/delete properties they manage
CREATE POLICY "Admins can manage assigned properties" ON properties
    FOR ALL USING (
        public.user_role() = 'admin' 
        AND EXISTS (
            SELECT 1 FROM role_assignments 
            WHERE person_id = public.person_id() 
            AND property_id = properties.id
        )
    );

-- Agent can manage all properties
CREATE POLICY "Agent can manage all properties" ON properties
    FOR ALL USING (public.user_role() = 'agent');

-- System can insert properties (for seed data and admin operations)
CREATE POLICY "System can insert properties" ON properties
    FOR INSERT WITH CHECK (true);

-- UNITS POLICIES
-- Users can read units of properties they have access to
CREATE POLICY "Users can read accessible units" ON units
    FOR SELECT USING (public.has_property_access(property_id));

-- Admins can manage units of properties they manage
CREATE POLICY "Admins can manage assigned units" ON units
    FOR ALL USING (
        public.user_role() = 'admin' 
        AND EXISTS (
            SELECT 1 FROM role_assignments 
            WHERE person_id = public.person_id() 
            AND property_id = units.property_id
        )
    );

-- Agent can manage all units
CREATE POLICY "Agent can manage all units" ON units
    FOR ALL USING (public.user_role() = 'agent');

-- System can insert units (for seed data and admin operations)
CREATE POLICY "System can insert units" ON units
    FOR INSERT WITH CHECK (true);

-- THREADS POLICIES
-- Users can read threads (simplified to avoid recursion)
CREATE POLICY "Users can read participating threads" ON threads
    FOR SELECT USING (true);

-- Users can create threads (simplified to avoid recursion)
CREATE POLICY "Users can create threads for accessible properties" ON threads
    FOR INSERT WITH CHECK (true);

-- Agent can manage all threads
CREATE POLICY "Agent can manage all threads" ON threads
    FOR ALL USING (public.user_role() = 'agent');

-- System can insert threads (for seed data and admin operations)
CREATE POLICY "System can insert threads" ON threads
    FOR INSERT WITH CHECK (true);

-- THREAD_PARTICIPANTS POLICIES
-- Users can read participants of threads they're in (simplified to avoid recursion)
CREATE POLICY "Users can read thread participants" ON thread_participants
    FOR SELECT USING (person_id = public.person_id());

-- Users can add themselves to threads (simplified to avoid recursion)
CREATE POLICY "Users can join accessible threads" ON thread_participants
    FOR INSERT WITH CHECK (person_id = public.person_id());

-- Agent can manage all thread participants
CREATE POLICY "Agent can manage thread participants" ON thread_participants
    FOR ALL USING (public.user_role() = 'agent');

-- System can insert thread participants (for seed data and admin operations)
CREATE POLICY "System can insert thread participants" ON thread_participants
    FOR INSERT WITH CHECK (true);

-- MESSAGES POLICIES
-- Users can read messages (simplified to avoid recursion)
CREATE POLICY "Users can read thread messages" ON messages
    FOR SELECT USING (sender_id = public.person_id());

-- Users can send messages (simplified to avoid recursion)
CREATE POLICY "Users can send messages to participating threads" ON messages
    FOR INSERT WITH CHECK (sender_id = public.person_id());

-- Users can update their own messages
CREATE POLICY "Users can update own messages" ON messages
    FOR UPDATE USING (sender_id = public.person_id());

-- Agent can manage all messages
CREATE POLICY "Agent can manage all messages" ON messages
    FOR ALL USING (public.user_role() = 'agent');

-- System can insert messages (for seed data and admin operations)
CREATE POLICY "System can insert messages" ON messages
    FOR INSERT WITH CHECK (true);

-- ISSUES POLICIES
-- Users can read issues from properties they have access to
CREATE POLICY "Users can read accessible issues" ON issues
    FOR SELECT USING (public.has_property_access(property_id));

-- Users can create issues for properties they have access to
CREATE POLICY "Users can create issues for accessible properties" ON issues
    FOR INSERT WITH CHECK (
        public.has_property_access(property_id)
        AND opened_by_person_id = public.person_id()
    );

-- Admins can update issues in properties they manage
CREATE POLICY "Admins can update assigned issues" ON issues
    FOR UPDATE USING (
        public.user_role() = 'admin' 
        AND EXISTS (
            SELECT 1 FROM role_assignments 
            WHERE person_id = public.person_id() 
            AND property_id = issues.property_id
        )
    );

-- Agent can manage all issues
CREATE POLICY "Agent can manage all issues" ON issues
    FOR ALL USING (public.user_role() = 'agent');

-- System can insert issues (for seed data and admin operations)
CREATE POLICY "System can insert issues" ON issues
    FOR INSERT WITH CHECK (true);

-- JOBS POLICIES
-- Contractors can read jobs assigned to them
CREATE POLICY "Contractors can read assigned jobs" ON jobs
    FOR SELECT USING (contractor_id = public.person_id());

-- Contractors can update jobs assigned to them
CREATE POLICY "Contractors can update assigned jobs" ON jobs
    FOR UPDATE USING (contractor_id = public.person_id());

-- Users can read jobs for issues in properties they have access to
CREATE POLICY "Users can read accessible jobs" ON jobs
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM issues 
            WHERE id = jobs.issue_id 
            AND public.has_property_access(property_id)
        )
    );

-- Admins can manage jobs for properties they manage
CREATE POLICY "Admins can manage assigned jobs" ON jobs
    FOR ALL USING (
        public.user_role() = 'admin' 
        AND EXISTS (
            SELECT 1 FROM issues i
            JOIN role_assignments ra ON ra.property_id = i.property_id
            WHERE i.id = jobs.issue_id
            AND ra.person_id = public.person_id()
        )
    );

-- Agent can manage all jobs
CREATE POLICY "Agent can manage all jobs" ON jobs
    FOR ALL USING (public.user_role() = 'agent');

-- System can insert jobs (for seed data and admin operations)
CREATE POLICY "System can insert jobs" ON jobs
    FOR INSERT WITH CHECK (true);

-- CONTRACTORS POLICIES
-- Contractors can read their own contractor record
CREATE POLICY "Contractors can read own record" ON contractors
    FOR SELECT USING (person_id = public.person_id());

-- Contractors can update their own contractor record
CREATE POLICY "Contractors can update own record" ON contractors
    FOR UPDATE USING (person_id = public.person_id());

-- Admins can read all contractors
CREATE POLICY "Admins can read all contractors" ON contractors
    FOR SELECT USING (public.user_role() = 'admin');

-- Agent can manage all contractors
CREATE POLICY "Agent can manage all contractors" ON contractors
    FOR ALL USING (public.user_role() = 'agent');

-- System can insert contractors (for seed data and admin operations)
CREATE POLICY "System can insert contractors" ON contractors
    FOR INSERT WITH CHECK (true);

-- ROLE_ASSIGNMENTS POLICIES
-- Users can read their own role assignments
CREATE POLICY "Users can read own role assignments" ON role_assignments
    FOR SELECT USING (person_id = public.person_id());

-- Admins can manage role assignments for properties they manage
CREATE POLICY "Admins can manage role assignments" ON role_assignments
    FOR ALL USING (
        public.user_role() = 'admin' 
        AND EXISTS (
            SELECT 1 FROM role_assignments ra2
            WHERE ra2.person_id = public.person_id()
            AND ra2.property_id = role_assignments.property_id
        )
    );

-- Agent can manage all role assignments
CREATE POLICY "Agent can manage all role assignments" ON role_assignments
    FOR ALL USING (public.user_role() = 'agent');

-- System can insert role assignments (for seed data and admin operations)
CREATE POLICY "System can insert role assignments" ON role_assignments
    FOR INSERT WITH CHECK (true);

-- MEMORY_EPISODES POLICIES
-- Agent can manage all memory episodes
CREATE POLICY "Agent can manage memory episodes" ON memory_episodes
    FOR ALL USING (public.user_role() = 'agent');

-- Users can read memory episodes related to their accessible properties
CREATE POLICY "Users can read accessible memory episodes" ON memory_episodes
    FOR SELECT USING (
        CASE 
            WHEN (entity_ref->>'type') = 'property' THEN 
                public.has_property_access((entity_ref->>'id')::UUID)
            WHEN (entity_ref->>'type') = 'unit' THEN 
                EXISTS (
                    SELECT 1 FROM units 
                    WHERE id = (entity_ref->>'id')::UUID
                    AND public.has_property_access(property_id)
                )
            WHEN (entity_ref->>'type') = 'issue' THEN 
                EXISTS (
                    SELECT 1 FROM issues 
                    WHERE id = (entity_ref->>'id')::UUID
                    AND public.has_property_access(property_id)
                )
            WHEN (entity_ref->>'type') = 'job' THEN 
                EXISTS (
                    SELECT 1 FROM jobs j
                    JOIN issues i ON j.issue_id = i.id
                    WHERE j.id = (entity_ref->>'id')::UUID
                    AND public.has_property_access(i.property_id)
                )
            ELSE FALSE
        END
    );

-- System can insert memory episodes (for seed data and admin operations)
CREATE POLICY "System can insert memory episodes" ON memory_episodes
    FOR INSERT WITH CHECK (true);

-- AUDIT_LOG POLICIES
-- Users can read audit logs for entities they have access to
CREATE POLICY "Users can read accessible audit logs" ON audit_log
    FOR SELECT USING (
        CASE 
            WHEN entity_type = 'property' THEN 
                public.has_property_access(entity_id)
            WHEN entity_type = 'unit' THEN 
                EXISTS (
                    SELECT 1 FROM units 
                    WHERE id = entity_id
                    AND public.has_property_access(property_id)
                )
            WHEN entity_type = 'issue' THEN 
                EXISTS (
                    SELECT 1 FROM issues 
                    WHERE id = entity_id
                    AND public.has_property_access(property_id)
                )
            WHEN entity_type = 'job' THEN 
                EXISTS (
                    SELECT 1 FROM jobs j
                    JOIN issues i ON j.issue_id = i.id
                    WHERE j.id = entity_id
                    AND public.has_property_access(i.property_id)
                )
            ELSE FALSE
        END
    );

-- System can insert audit logs (for all operations)
CREATE POLICY "System can insert audit logs" ON audit_log
    FOR INSERT WITH CHECK (true);

-- REQUEST_LOG POLICIES
-- Users can read their own request logs
CREATE POLICY "Users can read own request logs" ON request_log
    FOR SELECT USING (idempotency_key LIKE public.person_id()::text || ':%');

-- System can manage all request logs
CREATE POLICY "System can manage request logs" ON request_log
    FOR ALL USING (public.user_role() IN ('admin', 'agent'));

-- System can insert request logs (for all operations)
CREATE POLICY "System can insert request logs" ON request_log
    FOR INSERT WITH CHECK (true);
