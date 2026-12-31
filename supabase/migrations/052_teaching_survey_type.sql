-- Migration 052: survey type for the evaluation of teaching (ind. 33).
-- Kept apart from 053: a new enum value cannot be used in the transaction that adds it.

ALTER TYPE public.eval_type ADD VALUE IF NOT EXISTS 'evaluation_enseignements';
