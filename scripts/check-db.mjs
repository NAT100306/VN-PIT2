import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'fs'

const supabase = createClient(
  'https://nucjmqzyrykjddiikcsk.supabase.co',
  'sb_publishable_hQW_fxyE4gcCjnQFxFnJyw_m410tBcS'
)

// Test connection
const { data, error } = await supabase.from('employees').select('count').maybeSingle()
if (error && error.code === 'PGRST205') {
  console.log('Tables not yet created - need to run SQL via Supabase dashboard')
} else if (error) {
  console.log('Connection error:', error.message)
} else {
  console.log('Connected! employees table exists')
}
