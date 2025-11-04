-- Add mistake tagging and enhanced metadata to trades table
ALTER TABLE trades 
ADD COLUMN IF NOT EXISTS mistake_tags TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS trade_quality_rating INTEGER CHECK (trade_quality_rating >= 1 AND trade_quality_rating <= 5),
ADD COLUMN IF NOT EXISTS setup_description TEXT,
ADD COLUMN IF NOT EXISTS lessons_learned TEXT;

-- Create risk management settings table
CREATE TABLE IF NOT EXISTS risk_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  account_balance NUMERIC NOT NULL DEFAULT 10000,
  max_risk_per_trade_percent NUMERIC NOT NULL DEFAULT 2,
  daily_loss_limit_percent NUMERIC NOT NULL DEFAULT 5,
  max_position_size_percent NUMERIC NOT NULL DEFAULT 10,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id)
);

ALTER TABLE risk_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own risk settings"
  ON risk_settings FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own risk settings"
  ON risk_settings FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own risk settings"
  ON risk_settings FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own risk settings"
  ON risk_settings FOR DELETE
  USING (auth.uid() = user_id);

-- Create trigger for risk_settings updated_at
CREATE TRIGGER update_risk_settings_updated_at
  BEFORE UPDATE ON risk_settings
  FOR EACH ROW
  EXECUTE FUNCTION handle_updated_at();

-- Create AI insights table to store AI-generated analysis
CREATE TABLE IF NOT EXISTS ai_insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  insight_type TEXT NOT NULL, -- 'weekly_summary', 'pattern_detection', 'performance_analysis'
  content TEXT NOT NULL,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  start_date DATE,
  end_date DATE
);

ALTER TABLE ai_insights ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own AI insights"
  ON ai_insights FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own AI insights"
  ON ai_insights FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own AI insights"
  ON ai_insights FOR DELETE
  USING (auth.uid() = user_id);

-- Add index for faster queries
CREATE INDEX IF NOT EXISTS idx_ai_insights_user_type ON ai_insights(user_id, insight_type);
CREATE INDEX IF NOT EXISTS idx_ai_insights_dates ON ai_insights(user_id, start_date, end_date);