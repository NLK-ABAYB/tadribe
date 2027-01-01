-- Opens and clicks are no longer recorded: individual tracking needs the recipient's consent
-- (CNIL recommendation of 12 March 2026). Nobody can call the two functions that wrote them.
REVOKE EXECUTE ON FUNCTION public.track_email_open(UUID, TEXT, INET) FROM PUBLIC, anon, authenticated, service_role;
REVOKE EXECUTE ON FUNCTION public.track_email_click(UUID, TEXT, TEXT, INET) FROM PUBLIC, anon, authenticated, service_role;
