-- ============================================================
-- Schema tính thuế TNCN Việt Nam
-- Chạy lệnh này trong Supabase SQL Editor
-- ============================================================

-- 1. Bảng nhân viên
CREATE TABLE IF NOT EXISTS public.employees (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  ma_nv text UNIQUE NOT NULL,
  ho_ten text NOT NULL,
  don_vi text,
  ma_so_thue text,
  so_cccd text,
  da_nghi_viec boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL
);

-- 2. Bảng người phụ thuộc
CREATE TABLE IF NOT EXISTS public.dependents (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id uuid REFERENCES public.employees(id) ON DELETE CASCADE NOT NULL,
  ho_ten text NOT NULL,
  moi_quan_he text,
  ngay_sinh date,
  ma_so_thue text,
  so_cccd text,
  tu_thang_nam text,
  den_thang_nam text,
  khong_su_dung boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- 3. Bảng bản ghi thuế hàng tháng
CREATE TABLE IF NOT EXISTS public.tax_records (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  employee_id uuid REFERENCES public.employees(id) ON DELETE CASCADE NOT NULL,
  thang integer NOT NULL CHECK (thang BETWEEN 1 AND 12),
  nam integer NOT NULL,
  tong_thu_nhap numeric DEFAULT 0,
  khong_chiu_thue numeric DEFAULT 0,
  bao_hiem numeric DEFAULT 0,
  thu_nhap_chiu_thue numeric DEFAULT 0,
  giam_tru_ban_than numeric DEFAULT 11000000,
  so_nguoi_phu_thuoc integer DEFAULT 0,
  giam_tru_npt numeric DEFAULT 0,
  thu_nhap_tinh_thue numeric DEFAULT 0,
  thue_tncn numeric DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  UNIQUE(employee_id, thang, nam)
);

-- 4. Trigger tự động cập nhật updated_at cho employees
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

CREATE OR REPLACE TRIGGER update_employees_updated_at
  BEFORE UPDATE ON public.employees
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE OR REPLACE TRIGGER update_tax_records_updated_at
  BEFORE UPDATE ON public.tax_records
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 5. Row Level Security (RLS)
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dependents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tax_records ENABLE ROW LEVEL SECURITY;

-- Policy: Authenticated users can do everything (kế toán trong công ty)
CREATE POLICY "Authenticated users full access on employees"
  ON public.employees FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users full access on dependents"
  ON public.dependents FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Authenticated users full access on tax_records"
  ON public.tax_records FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- 6. Indexes để tối ưu truy vấn
CREATE INDEX IF NOT EXISTS idx_employees_ma_nv ON public.employees(ma_nv);
CREATE INDEX IF NOT EXISTS idx_employees_da_nghi_viec ON public.employees(da_nghi_viec);
CREATE INDEX IF NOT EXISTS idx_dependents_employee_id ON public.dependents(employee_id);
CREATE INDEX IF NOT EXISTS idx_tax_records_employee_id ON public.tax_records(employee_id);
CREATE INDEX IF NOT EXISTS idx_tax_records_thang_nam ON public.tax_records(thang, nam);
