-- Signature électronique par Docusign.
-- Les demandes ne sont écrites que par la fonction request-signature : l'équipe les lit,
-- mais ne peut pas déclarer elle-même un document signé ni pointer vers une autre enveloppe.
ALTER TABLE public.signature_requests ALTER COLUMN provider SET DEFAULT 'docusign';

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.signature_requests FROM anon, authenticated;

-- Une seule demande en cours par document
CREATE UNIQUE INDEX IF NOT EXISTS uq_signature_requests_open
  ON public.signature_requests (document_type, document_id)
  WHERE status IN ('draft', 'pending', 'in_progress');
