-- Add symbol_category to backtest_trades table
ALTER TABLE backtest_trades 
ADD COLUMN symbol_category text CHECK (symbol_category IN ('forex', 'crypto', 'indices', 'commodity'));