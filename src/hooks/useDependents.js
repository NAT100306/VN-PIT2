import { useState } from 'react'
import { supabase } from '../lib/supabase'

export function useDependents() {
  const [dependents, setDependents] = useState([])
  const [loading, setLoading] = useState(false)

  const fetchDependents = async (employeeId) => {
    setLoading(true)
    const { data, error } = await supabase
      .from('dependents')
      .select('*')
      .eq('employee_id', employeeId)
      .order('ho_ten', { ascending: true })
    if (!error) setDependents(data || [])
    setLoading(false)
    return { data, error }
  }

  const fetchAllDependents = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('dependents')
      .select('*, employees(ma_nv, ho_ten)')
      .order('ho_ten', { ascending: true })
    if (!error) setDependents(data || [])
    setLoading(false)
    return { data, error }
  }

  const createDependent = async (payload) => {
    const { data, error } = await supabase.from('dependents').insert([payload]).select().single()
    if (!error) setDependents(prev => [...prev, data])
    return { data, error }
  }

  const updateDependent = async (id, payload) => {
    const { data, error } = await supabase.from('dependents').update(payload).eq('id', id).select().single()
    if (!error) setDependents(prev => prev.map(d => d.id === id ? data : d))
    return { data, error }
  }

  const deleteDependent = async (id) => {
    const { error } = await supabase.from('dependents').delete().eq('id', id)
    if (!error) setDependents(prev => prev.filter(d => d.id !== id))
    return { error }
  }

  return { dependents, loading, fetchDependents, fetchAllDependents, createDependent, updateDependent, deleteDependent }
}
