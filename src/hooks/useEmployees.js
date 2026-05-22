import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

export function useEmployees() {
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchEmployees = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('employees')
      .select('*')
      .order('ho_ten', { ascending: true })
    if (error) setError(error.message)
    else setEmployees(data || [])
    setLoading(false)
  }

  useEffect(() => { fetchEmployees() }, [])

  const createEmployee = async (payload) => {
    const { data, error } = await supabase.from('employees').insert([payload]).select().single()
    if (!error) setEmployees(prev => [...prev, data].sort((a, b) => a.ho_ten.localeCompare(b.ho_ten, 'vi')))
    return { data, error }
  }

  const updateEmployee = async (id, payload) => {
    const { data, error } = await supabase.from('employees').update(payload).eq('id', id).select().single()
    if (!error) setEmployees(prev => prev.map(e => e.id === id ? data : e))
    return { data, error }
  }

  const deleteEmployee = async (id) => {
    const { error } = await supabase.from('employees').delete().eq('id', id)
    if (!error) setEmployees(prev => prev.filter(e => e.id !== id))
    return { error }
  }

  return { employees, loading, error, fetchEmployees, createEmployee, updateEmployee, deleteEmployee }
}
