import { useState, useEffect } from 'react'
import { useTaxRecords } from '../hooks/useTaxRecords'
import { formatVND } from '../lib/taxCalculator'
import { FileText, Loader2, Eye, ChevronDown, Search } from 'lucide-react'

export default function TaxHistoryPage() {
  const now = new Date()
  const [thang, setThang] = useState(now.getMonth() + 1)
  const [nam, setNam] = useState(now.getFullYear())
  const [search, setSearch] = useState('')
  const { records, loading, fetchByThangNam } = useTaxRecords()

  useEffect(() => { fetchByThangNam(thang, nam) }, [thang, nam])

  const filtered = records.filter(r => {
    if (!search) return true
    const emp = r.employees
    return emp?.ho_ten?.toLowerCase().includes(search.toLowerCase()) ||
      emp?.ma_nv?.toLowerCase().includes(search.toLowerCase())
  })

  const totalTax = filtered.reduce((s, r) => s + (r.thue_tncn || 0), 0)
  const totalIncome = filtered.reduce((s, r) => s + (r.tong_thu_nhap || 0), 0)

  return (
    <div className="animate-fade-in">
      <div className="mb-6">
        <h1 className="page-title">Lịch sử thuế TNCN</h1>
        <p className="text-slate-400 text-sm mt-1">Xem bản ghi thuế theo tháng</p>
      </div>

      {/* Filters */}
      <div className="glass-card p-4 mb-4 flex flex-col sm:flex-row gap-3">
        <select id="hs-thang" className="input-field sm:w-32" value={thang} onChange={e => setThang(+e.target.value)}>
          {Array.from({length:12},(_,i)=>i+1).map(m => <option key={m} value={m}>Tháng {m}</option>)}
        </select>
        <select id="hs-nam" className="input-field sm:w-28" value={nam} onChange={e => setNam(+e.target.value)}>
          {[2022,2023,2024,2025,2026].map(y => <option key={y} value={y}>{y}</option>)}
        </select>
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input id="hs-search" className="input-field pl-9" placeholder="Tìm nhân viên..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>

      {/* Summary */}
      {!loading && records.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
          {[
            { label: 'Số nhân viên', value: filtered.length.toString() },
            { label: 'Tổng thu nhập', value: formatVND(totalIncome) },
            { label: 'Tổng thuế TNCN', value: formatVND(totalTax) },
            { label: 'Tỷ lệ thuế', value: totalIncome ? `${((totalTax/totalIncome)*100).toFixed(1)}%` : '0%' },
          ].map(s => (
            <div key={s.label} className="glass-card p-4">
              <p className="text-xs text-slate-400 mb-1">{s.label}</p>
              <p className="text-lg font-bold text-white">{s.value}</p>
            </div>
          ))}
        </div>
      )}

      {/* Table */}
      <div className="glass-card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16"><Loader2 size={28} className="animate-spin text-indigo-500" /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <FileText size={40} className="mx-auto mb-3 opacity-40" />
            <p>Không có dữ liệu thuế tháng {thang}/{nam}</p>
            <p className="text-xs mt-1">Hãy import dữ liệu tại trang "Tính thuế TNCN"</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-700/50">
                  <th className="table-header">Mã NV</th>
                  <th className="table-header">Họ và tên</th>
                  <th className="table-header hidden md:table-cell">Đơn vị</th>
                  <th className="table-header hidden md:table-cell">Tổng TN</th>
                  <th className="table-header hidden lg:table-cell">TN Tính Thuế</th>
                  <th className="table-header hidden lg:table-cell">Số NPT</th>
                  <th className="table-header">Thuế TNCN</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(r => (
                  <tr key={r.id} className="table-row">
                    <td className="table-cell font-mono text-indigo-400">{r.employees?.ma_nv}</td>
                    <td className="table-cell font-medium">{r.employees?.ho_ten}</td>
                    <td className="table-cell hidden md:table-cell text-slate-400 text-xs">{r.employees?.don_vi || '—'}</td>
                    <td className="table-cell hidden md:table-cell">{formatVND(r.tong_thu_nhap)}</td>
                    <td className="table-cell hidden lg:table-cell">{formatVND(r.thu_nhap_tinh_thue)}</td>
                    <td className="table-cell hidden lg:table-cell text-center">
                      <span className="badge badge-blue">{r.so_nguoi_phu_thuoc}</span>
                    </td>
                    <td className="table-cell font-semibold text-emerald-400">{formatVND(r.thue_tncn)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-slate-800/60 border-t-2 border-slate-600">
                  <td colSpan={3} className="table-cell font-semibold text-white">Tổng cộng</td>
                  <td className="table-cell hidden md:table-cell font-semibold text-white">{formatVND(totalIncome)}</td>
                  <td className="table-cell hidden lg:table-cell"></td>
                  <td className="table-cell hidden lg:table-cell"></td>
                  <td className="table-cell font-bold text-emerald-400">{formatVND(totalTax)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
