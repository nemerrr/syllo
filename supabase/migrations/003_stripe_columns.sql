-- Add Stripe columns to student_profiles for payment integration
ALTER TABLE student_profiles ADD COLUMN IF NOT EXISTS stripe_customer_id TEXT;
ALTER TABLE student_profiles ADD COLUMN IF NOT EXISTS stripe_subscription_id TEXT;

-- Index for webhook lookups by customer ID
CREATE INDEX IF NOT EXISTS idx_student_profiles_stripe_customer
  ON student_profiles(stripe_customer_id)
  WHERE stripe_customer_id IS NOT NULL;
