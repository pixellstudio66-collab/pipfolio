-- Add reason column to trades table
ALTER TABLE public.trades 
ADD COLUMN reason text;