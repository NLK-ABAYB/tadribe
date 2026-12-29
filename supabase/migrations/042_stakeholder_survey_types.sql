-- Migration 042: survey types for companies and funders (ind. 30).
-- Kept apart from 043: a new enum value cannot be used in the transaction that adds it.

ALTER TYPE public.eval_type ADD VALUE IF NOT EXISTS 'satisfaction_entreprise';
ALTER TYPE public.eval_type ADD VALUE IF NOT EXISTS 'satisfaction_financeur';
