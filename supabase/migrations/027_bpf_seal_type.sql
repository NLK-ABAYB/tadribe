-- Extend document_seal_type with 'bpf' so BPF (Cerfa 10443) generations
-- can be sealed via the same document_seals + verify_document_seal pipeline
-- used by invoices / conventions / certificates.
ALTER TYPE public.document_seal_type ADD VALUE IF NOT EXISTS 'bpf';
