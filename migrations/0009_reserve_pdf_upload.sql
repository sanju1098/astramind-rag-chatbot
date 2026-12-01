-- Custom SQL migration file, put your code below! --

CREATE OR REPLACE FUNCTION reserve_pdf_upload(
  p_user_id TEXT,
  p_name TEXT,
  p_type TEXT,
  p_size INTEGER,
  p_max_bytes BIGINT,
  p_max_files INTEGER,
  p_max_active_jobs INTEGER
)

RETURNS INTEGER
LANGUAGE plpgsql
VOLATILE
SECURITY INVOKER
AS $$
DECLARE
  v_used_bytes BIGINT;
  v_file_count BIGINT;
  v_active_jobs BIGINT;
  v_file_id INTEGER;

BEGIN
  IF p_size <= 0
    OR p_size > 524288000
  THEN
    RETURN NULL;
  END IF;

  -- Serialize upload reservations
  -- belonging to the same user.

  PERFORM id
  FROM public."user"
  WHERE id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT
    COALESCE(SUM(size), 0),
    COUNT(*),
    COUNT(*) FILTER (
      WHERE status IN (
        'uploading',
        'queued',
        'processing'
      )
    )

  INTO
    v_used_bytes,
    v_file_count,
    v_active_jobs
  FROM public.files
  WHERE user_id = p_user_id
    AND deleted_at IS NULL;

  IF
    v_used_bytes + p_size > p_max_bytes
    OR v_file_count >= p_max_files
    OR v_active_jobs >= p_max_active_jobs

  THEN
    RETURN NULL;
  END IF;

  INSERT INTO public.files (
    user_id,
    name,
    type,
    size,
    status,
    progress,
    chunk_count,
    processed_chunks,
    last_upload_activity_at,
    updated_at
  )

  VALUES (
    p_user_id,
    p_name,
    p_type,
    p_size,
    'uploading',
    0,
    0,
    0,
    NOW(),
    NOW()
  )

  RETURNING id INTO v_file_id;
  RETURN v_file_id;

END;

$$;
