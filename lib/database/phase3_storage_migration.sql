-- ============================================================================
-- AURORA PATHSHALA OS — PHASE 3: MULTI-SCHOOL CLOUD STORAGE BUCKET (`aurora-media`)
-- Safe & 100% Idempotent: Run this ONCE in Supabase Dashboard -> SQL Editor.
-- Stores student photos, school logos, banners & official digital signatures
-- outside PostgreSQL rows so your database stays blazingly fast at 10,000+ students.
-- ============================================================================

-- 1. Create Public CDN Media Bucket (5 MB per file limit, images only)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'aurora-media',
  'aurora-media',
  TRUE,
  5242880,
  ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']
)
ON CONFLICT (id) DO UPDATE
  SET public = TRUE,
      file_size_limit = 5242880,
      allowed_mime_types = ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml'];

-- 2. Public Read Policy (for fast CDN rendering on Smart ID Cards, Print PDFs & Emails)
DROP POLICY IF EXISTS "aurora_media_public_read" ON storage.objects;
CREATE POLICY "aurora_media_public_read"
  ON storage.objects
  FOR SELECT
  USING (bucket_id = 'aurora-media');

-- 3. Strict Multi-School Write/Update/Delete Policies
--    Object path format: schools/<school_id>/<folder>/<filename>
--    School A members can ONLY write inside schools/<schoolA_id>/...
DROP POLICY IF EXISTS "aurora_media_school_insert" ON storage.objects;
CREATE POLICY "aurora_media_school_insert"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'aurora-media'
    AND split_part(name, '/', 1) = 'schools'
    AND split_part(name, '/', 2) ~* '^[0-9a-f-]{36}$'
    AND public.is_active_school_member(split_part(name, '/', 2)::uuid)
  );

DROP POLICY IF EXISTS "aurora_media_school_update" ON storage.objects;
CREATE POLICY "aurora_media_school_update"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'aurora-media'
    AND split_part(name, '/', 1) = 'schools'
    AND split_part(name, '/', 2) ~* '^[0-9a-f-]{36}$'
    AND public.is_active_school_member(split_part(name, '/', 2)::uuid)
  );

DROP POLICY IF EXISTS "aurora_media_school_delete" ON storage.objects;
CREATE POLICY "aurora_media_school_delete"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'aurora-media'
    AND split_part(name, '/', 1) = 'schools'
    AND split_part(name, '/', 2) ~* '^[0-9a-f-]{36}$'
    AND public.is_active_school_member(split_part(name, '/', 2)::uuid)
  );
