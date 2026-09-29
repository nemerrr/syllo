-- Run this in Supabase SQL Editor

-- 1. Add plan to student_profiles
ALTER TABLE student_profiles ADD COLUMN IF NOT EXISTS plan TEXT DEFAULT 'free';

-- 2. Daily credits tracking table
CREATE TABLE IF NOT EXISTS daily_credits (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  date DATE DEFAULT CURRENT_DATE NOT NULL,
  credits_used INTEGER DEFAULT 0 NOT NULL,
  UNIQUE(user_id, date)
);

ALTER TABLE daily_credits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read own credits"
  ON daily_credits FOR SELECT
  USING (auth.uid() = user_id);

CREATE INDEX IF NOT EXISTS daily_credits_user_date_idx ON daily_credits(user_id, date);

-- 3. Function to safely increment credits (called server-side)
CREATE OR REPLACE FUNCTION increment_daily_credits(p_user_id UUID, p_cost INTEGER)
RETURNS TABLE(credits_used INTEGER) AS $$
BEGIN
  INSERT INTO daily_credits (user_id, date, credits_used)
  VALUES (p_user_id, CURRENT_DATE, p_cost)
  ON CONFLICT (user_id, date)
  DO UPDATE SET credits_used = daily_credits.credits_used + p_cost;

  RETURN QUERY
    SELECT dc.credits_used FROM daily_credits dc
    WHERE dc.user_id = p_user_id AND dc.date = CURRENT_DATE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
