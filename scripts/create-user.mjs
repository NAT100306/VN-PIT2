import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://nucjmqzyrykjddiikcsk.supabase.co'
const SERVICE_ROLE_KEY = process.argv[2] || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im51Y2ptcXp5cnlramRkaWlrY3NrIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3OTM3MDgyMiwiZXhwIjoyMDk0OTQ2ODIyfQ.yk-XPe-51o72jUSvJD6nK4XOK4Ii_CWt8xPXWGVZO3c'

const email = process.argv[3] || 'ketoan@company.com'
const password = process.argv[4] || 'Admin123456!'

if (!SERVICE_ROLE_KEY) {
  console.error('❌ Vui lòng cung cấp service_role key!')
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

console.log('🚀 Đang tạo tài khoản kế toán...')
console.log('Email:', email)
console.log('Password:', password)

const { data, error } = await supabase.auth.admin.createUser({
  email,
  password,
  email_confirm: true
})

if (error) {
  console.error('❌ Tạo tài khoản thất bại:', error.message)
} else {
  console.log('✅ Tạo tài khoản thành công!')
  console.log('User ID:', data.user.id)
}
