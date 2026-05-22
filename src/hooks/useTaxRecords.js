import { useState, useCallback } from 'react'
import { supabase } from '../lib/supabase'

export function useTaxRecords() {
  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(false)

  const fetchByThangNam = useCallback(async (thang, nam) => {
    setLoading(true)
    const { data, error } = await supabase
      .from('tax_records')
      .select('*, employees(ma_nv, ho_ten, don_vi, ma_so_thue)')
      .eq('thang', thang)
      .eq('nam', nam)
    if (!error) {
      // Sắp xếp theo tên nhân viên client-side
      const sorted = (data || []).sort((a, b) =>
        (a.employees?.ho_ten || '').localeCompare(b.employees?.ho_ten || '', 'vi')
      )
      setRecords(sorted)
    }
    setLoading(false)
    return { data, error }
  }, [])

  const fetchByEmployee = useCallback(async (employeeId) => {
    setLoading(true)
    const { data, error } = await supabase
      .from('tax_records')
      .select('*')
      .eq('employee_id', employeeId)
      .order('nam', { ascending: false })
      .order('thang', { ascending: false })
    setLoading(false)
    return { data, error }
  }, [])

  const fetchQuyetToanNam = useCallback(async (nam) => {
    setLoading(true)
    const { data, error } = await supabase
      .from('tax_records')
      .select('*, employees(ma_nv, ho_ten, don_vi, ma_so_thue)')
      .eq('nam', nam)
    setLoading(false)
    return { data, error }
  }, [])

  const upsertRecords = async (records) => {
    const { data, error } = await supabase
      .from('tax_records')
      .upsert(records, { onConflict: 'employee_id,thang,nam' })
      .select()
    return { data, error }
  }

  const deleteRecord = async (id) => {
    const { error } = await supabase.from('tax_records').delete().eq('id', id)
    if (!error) setRecords(prev => prev.filter(r => r.id !== id))
    return { error }
  }

  return { records, loading, fetchByThangNam, fetchByEmployee, fetchQuyetToanNam, upsertRecords, deleteRecord }
}
