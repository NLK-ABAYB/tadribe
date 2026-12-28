-- Migration 031: repair the audit trigger from migration 024.
-- Supabase installs pgcrypto in the "extensions" schema, so digest() was not
-- found and every write on the 13 audited tables failed.
ALTER FUNCTION public.log_audit() SET search_path = public, extensions;
ALTER FUNCTION public.verify_audit_chain(UUID) SET search_path = public, extensions;

-- now() is frozen for a whole transaction: rows written together shared one
-- timestamp and the hash chain could not be replayed in order.
ALTER TABLE public.audit_log ALTER COLUMN occurred_at SET DEFAULT clock_timestamp();
