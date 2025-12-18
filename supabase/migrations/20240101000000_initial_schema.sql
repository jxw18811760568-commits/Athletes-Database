-- Users table (extends Supabase auth.users but we manage extra profile info here if needed,
-- though the requirements link athletes to auth.users.id directly. 
-- The tech doc mentions a 'users' table. We'll create it and trigger it on auth.users creation if we want to sync, 
-- or just rely on it being the profile table. 
-- For simplicity and following the tech doc strictly, we create a users table.
-- Note: In Supabase, usually profiles are linked to auth.users. 
-- Here we'll assume this 'users' table is for application-specific user profiles.)

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    role VARCHAR(20) DEFAULT 'researcher' CHECK (role IN ('researcher', 'assistant', 'coach')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own profile" ON users
    FOR SELECT USING (auth.uid() = id);
    
CREATE POLICY "Users can update their own profile" ON users
    FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert their own profile" ON users
    FOR INSERT WITH CHECK (auth.uid() = id);

-- Athletes table
CREATE TABLE IF NOT EXISTS athletes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    gender VARCHAR(10) CHECK (gender IN ('male', 'female')),
    age INTEGER CHECK (age > 0 AND age < 100),
    sport VARCHAR(50) NOT NULL,
    height DECIMAL(5,2),
    weight DECIMAL(5,2),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_athletes_user_id ON athletes(user_id);
CREATE INDEX IF NOT EXISTS idx_athletes_sport ON athletes(sport);

ALTER TABLE athletes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own athletes" ON athletes
    FOR ALL USING (auth.uid() = user_id);

-- Metrics table
CREATE TABLE IF NOT EXISTS metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    category VARCHAR(50) NOT NULL,
    unit VARCHAR(20),
    min_value DECIMAL(10,2),
    max_value DECIMAL(10,2),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Test Sessions table
CREATE TABLE IF NOT EXISTS test_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    test_date DATE NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE test_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own test sessions" ON test_sessions
    FOR ALL USING (auth.uid() = user_id);

-- Test Records table
CREATE TABLE IF NOT EXISTS test_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    athlete_id UUID NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
    test_session_id UUID NOT NULL REFERENCES test_sessions(id) ON DELETE CASCADE,
    metric_id UUID NOT NULL REFERENCES metrics(id),
    value DECIMAL(10,2) NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_test_records_athlete_id ON test_records(athlete_id);
CREATE INDEX IF NOT EXISTS idx_test_records_test_session_id ON test_records(test_session_id);
CREATE INDEX IF NOT EXISTS idx_test_records_metric_id ON test_records(metric_id);
CREATE INDEX IF NOT EXISTS idx_test_records_created_at ON test_records(created_at DESC);

ALTER TABLE test_records ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own test records" ON test_records
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM athletes 
            WHERE athletes.id = test_records.athlete_id 
            AND athletes.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can insert their own test records" ON test_records
    FOR INSERT WITH CHECK (
        EXISTS (
            SELECT 1 FROM athletes 
            WHERE athletes.id = test_records.athlete_id 
            AND athletes.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can update their own test records" ON test_records
    FOR UPDATE USING (
        EXISTS (
            SELECT 1 FROM athletes 
            WHERE athletes.id = test_records.athlete_id 
            AND athletes.user_id = auth.uid()
        )
    );

CREATE POLICY "Users can delete their own test records" ON test_records
    FOR DELETE USING (
        EXISTS (
            SELECT 1 FROM athletes 
            WHERE athletes.id = test_records.athlete_id 
            AND athletes.user_id = auth.uid()
        )
    );

-- Initial Data for Metrics
INSERT INTO metrics (name, category, unit, min_value, max_value) VALUES
('30米冲刺', 'speed', '秒', 3.0, 8.0),
('立定跳远', 'power', '厘米', 100, 400),
('YO-YO测试', 'endurance', '级别', 1, 23),
('灵敏性测试', 'agility', '秒', 5.0, 20.0),
('卧推最大重量', 'strength', '公斤', 20, 200),
('深蹲最大重量', 'strength', '公斤', 30, 300)
ON CONFLICT DO NOTHING;

-- Permissions
GRANT SELECT ON metrics TO anon;
GRANT SELECT ON metrics TO authenticated;

GRANT ALL PRIVILEGES ON users TO authenticated;
GRANT ALL PRIVILEGES ON athletes TO authenticated;
GRANT ALL PRIVILEGES ON test_sessions TO authenticated;
GRANT ALL PRIVILEGES ON test_records TO authenticated;

-- Grant usage on sequences if any (UUIDs are used so mostly not needed but good practice for serials)
GRANT USAGE ON SCHEMA public TO anon;
GRANT USAGE ON SCHEMA public TO authenticated;
