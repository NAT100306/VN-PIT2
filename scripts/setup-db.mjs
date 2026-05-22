/**
 * Script tạo Supabase tables tự động
 * Yêu cầu: SUPABASE_SERVICE_ROLE_KEY
 * 
 * Cách lấy service_role key:
 * 1. Mở https://supabase.com/dashboard/project/nucjmqzyrykjddiikcsk/settings/api
 * 2. Copy "service_role" key (bắt đầu bằng eyJ...)
 * 3. Chạy: node scripts/setup-db.mjs <service_role_key>
 */

import { readFileSync } from 'fs'
import { fileURLToPath } from 'url'
import { dirname, join } from 'path'

const __dirname = dirname(fileURLToPath(import.meta.url))

const SUPABASE_URL = 'https://nucjmqzyrykjddiikcsk.supabase.co'
const SERVICE_ROLE_KEY = process.argv[2]

if (!SERVICE_ROLE_KEY) {
  console.error('❌ Cần cung cấp service_role key!')
  console.error('')
  console.error('Cách lấy:')
  console.error('  1. Mở: https://supabase.com/dashboard/project/nucjmqzyrykjddiikcsk/settings/api')
  console.error('  2. Copy "service_role" key (bắt đầu bằng eyJ...)')
  console.error('  3. Chạy: node scripts/setup-db.mjs <service_role_key>')
  process.exit(1)
}

const SQL = `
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

-- 3. Bảng bản ghi thuế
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

-- 4. Trigger updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_employees_updated_at ON public.employees;
CREATE TRIGGER update_employees_updated_at
  BEFORE UPDATE ON public.employees
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_tax_records_updated_at ON public.tax_records;
CREATE TRIGGER update_tax_records_updated_at
  BEFORE UPDATE ON public.tax_records
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 5. Row Level Security
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.dependents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tax_records ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "Authenticated users full access on employees" ON public.employees;
DROP POLICY IF EXISTS "Authenticated users full access on dependents" ON public.dependents;
DROP POLICY IF EXISTS "Authenticated users full access on tax_records" ON public.tax_records;

-- Create policies
CREATE POLICY "Authenticated users full access on employees"
  ON public.employees FOR ALL TO authenticated
  USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users full access on dependents"
  ON public.dependents FOR ALL TO authenticated
  USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users full access on tax_records"
  ON public.tax_records FOR ALL TO authenticated
  USING (true) WITH CHECK (true);

-- 6. Indexes
CREATE INDEX IF NOT EXISTS idx_employees_ma_nv ON public.employees(ma_nv);
CREATE INDEX IF NOT EXISTS idx_employees_da_nghi_viec ON public.employees(da_nghi_viec);
CREATE INDEX IF NOT EXISTS idx_dependents_employee_id ON public.dependents(employee_id);
CREATE INDEX IF NOT EXISTS idx_tax_records_employee_id ON public.tax_records(employee_id);
CREATE INDEX IF NOT EXISTS idx_tax_records_thang_nam ON public.tax_records(thang, nam);
`

async function runQuery(sql) {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/exec_sql`, {
    method: 'POST',
    headers: {
      'apikey': SERVICE_ROLE_KEY,
      'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ sql })
  })
  return { status: res.status, body: await res.text() }
}

async function runSQLViaManagementAPI(sql) {
  const res = await fetch(`https://api.supabase.com/v1/projects/nucjmqzyrykjddiikcsk/database/query`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${SERVICE_ROLE_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ query: sql })
  })
  return { status: res.status, body: await res.text() }
}

console.log('🚀 Đang tạo Supabase database schema...')
console.log('URL:', SUPABASE_URL)
console.log('Key:', SERVICE_ROLE_KEY.substring(0, 20) + '...')
console.log('')

// Try Management API first
let result = await runSQLViaManagementAPI(SQL)
console.log('Management API Status:', result.status)

if (result.status === 200 || result.status === 201) {
  console.log('✅ Tạo schema thành công qua Management API!')
  console.log(result.body.substring(0, 500))
} else {
  console.log('Management API failed:', result.body.substring(0, 300))
  console.log('')
  console.log('⚠️ Không thể tạo schema tự động.')
  console.log('→ Vui lòng chạy SQL thủ công tại:')
  console.log('  https://supabase.com/dashboard/project/nucjmqzyrykjddiikcsk/sql/new')
}
