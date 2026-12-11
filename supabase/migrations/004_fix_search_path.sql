-- Fix: Add SET search_path to SECURITY DEFINER function to prevent privilege escalation
-- This ensures the function always executes in the public schema context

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
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
