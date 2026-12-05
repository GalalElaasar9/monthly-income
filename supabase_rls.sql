-- =========================================================================
-- Supabase Row Level Security (RLS) Setup for Raseedi (public.user_data)
-- شغّل هذا الكود مرة واحدة في Supabase Dashboard -> SQL Editor -> New Query
-- =========================================================================

-- 1. تفعيل الحماية على مستوى الصفوف (Row Level Security)
ALTER TABLE public.user_data ENABLE ROW LEVEL SECURITY;

-- 2. إزالة أي سياسات قديمة مفتوحة إن وجدت
DROP POLICY IF EXISTS "Allow all access" ON public.user_data;
DROP POLICY IF EXISTS "Enable read access for all users" ON public.user_data;
DROP POLICY IF EXISTS "Enable insert for all users" ON public.user_data;
DROP POLICY IF EXISTS "Enable update for all users" ON public.user_data;
DROP POLICY IF EXISTS "Users can read own data" ON public.user_data;
DROP POLICY IF EXISTS "Users can insert own data" ON public.user_data;
DROP POLICY IF EXISTS "Users can update own data" ON public.user_data;
DROP POLICY IF EXISTS "Users can delete own data" ON public.user_data;

-- 3. سياسات صارمة: لا يُسمح إلا للمستخدم الموثق في Supabase Auth بالوصول لصفه فقط (المطابق لبريده في JWT)
CREATE POLICY "Users can read own data"
ON public.user_data
FOR SELECT
TO authenticated
USING (
  lower(coalesce(auth.jwt() ->> 'email', '')) = lower(id)
);

CREATE POLICY "Users can insert own data"
ON public.user_data
FOR INSERT
TO authenticated
WITH CHECK (
  lower(coalesce(auth.jwt() ->> 'email', '')) = lower(id)
);

CREATE POLICY "Users can update own data"
ON public.user_data
FOR UPDATE
TO authenticated
USING (
  lower(coalesce(auth.jwt() ->> 'email', '')) = lower(id)
)
WITH CHECK (
  lower(coalesce(auth.jwt() ->> 'email', '')) = lower(id)
);

CREATE POLICY "Users can delete own data"
ON public.user_data
FOR DELETE
TO authenticated
USING (
  lower(coalesce(auth.jwt() ->> 'email', '')) = lower(id)
);

-- 4. حذف الصف القديم التجريبي غير المرتبط بحساب حقيقي (اختياري وموصى به)
DELETE FROM public.user_data WHERE id = 'local@device.app';
