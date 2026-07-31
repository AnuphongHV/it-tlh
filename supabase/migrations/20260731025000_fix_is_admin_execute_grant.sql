-- Fix: admin write policies (categories/guides insert-update-delete and the
-- storage-upload policy) call public.is_admin(auth.uid()). RLS policy
-- expressions are evaluated as the querying role, so the `authenticated` role
-- must be able to EXECUTE is_admin. The initial migration revoked that grant,
-- which made every admin write fail with:
--   "permission denied for function is_admin"
-- is_admin is SECURITY DEFINER and returns only a boolean, so granting EXECUTE
-- to authenticated is safe. anon keeps no execute right (it has no write policies).
GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO authenticated;
