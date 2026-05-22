import { useState } from 'react'
import { useEmployees } from '../hooks/useEmployees'
import { useDependents } from '../hooks/useDependents'
import { useTaxRecords } from '../hooks/useTaxRecords'
import { tinhThueTNCV, formatVND } from '../lib/taxCalculator'
import { parseExcelThuNhap, downloadMauThuNhap, exportExcelBaoCaoThue } from '../utils/excelUtils'
import { supabase } from '../lib/supabase'
import {
  Upload, Download, Calculator, Eye, Loader2, X,
  AlertCircle, CheckCircle, ChevronDown, FileText, Info
} from 'lucide-react'

// ---- Tax Detail Modal ----
function TaxDetailModal({ record, onClose }) {
  const { thu_nhap_chiu_thue, giam_tru_ban_than, so_nguoi_phu_thuoc, giam_tru_npt, thu_nhap_tinh_thue, thue_tncn } = record
  const rows = [
    ['Tổng thu nhập', formatVND(record.tong_thu_nhap)],
    ['(-) Không chịu thuế', `- ${formatVND(record.khong_chiu_thue)}`],
    ['= Thu nhập chịu thuế', formatVND(thu_nhap_chiu_thue), true],
    ['(-) Bảo hiểm bắt buộc', `- ${formatVND(record.bao_hiem)}`],
    ['(-) Giảm trừ bản thân', `- ${formatVND(giam_tru_ban_than)}`],
    [`(-) Giảm trừ NPT (${so_nguoi_phu_thuoc} người)`, `- ${formatVND(giam_tru_npt)}`],
    ['= Thu nhập tính thuế', formatVND(thu_nhap_tinh_thue), true],
    ['THUẾ TNCN PHẢI NỘP', formatVND(thue_tncn), true, 'text-gradient text-xl'],
  ]
  return (
    <div className="modal-overlay animate-fade-in" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-content animate-slide-up">
        <div className="flex items-center justify-between p-6 border-b border-slate-700/50">
          <div>
            <h2 className="section-title">{record.employees?.ho_ten}</h2>
            <p className="text-slate-400 text-sm">{record.employees?.ma_nv} • Tháng {record.thang}/{record.nam}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X size={20} /></button>
        </div>
        <div className="p-6">
          <div className="space-y-2">
            {rows.map(([label, value, highlight, cls]) => (
              <div key={label} className={`flex justify-between items-center py-2.5 ${highlight ? 'border-t border-slate-600/50 mt-3 pt-3' : ''}`}>
                <span className={`text-sm ${highlight ? 'font-semibold text-white' : 'text-slate-400'}`}>{label}</span>
                <span className={`text-sm font-semibold ${cls || (highlight ? 'text-white' : 'text-slate-200')}`}>{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function TaxPage() {
  const now = new Date()
  const [thang, setThang] = useState(now.getMonth() + 1)
  const [nam, setNam] = useState(now.getFullYear())
  const [file, setFile] = useState(null)
  const [previewData, setPreviewData] = useState([])
  const [results, setResults] = useState([])
  const [calculating, setCalculating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const [dragOver, setDragOver] = useState(false)
  const [detailRecord, setDetailRecord] = useState(null)

  const { employees } = useEmployees()
  const { fetchDependents } = useDependents()
  const { upsertRecords } = useTaxRecords()

  const handleFile = async (f) => {
    if (!f) return
    setFile(f)
    setError('')
    setResults([])
    setSaved(false)
    try {
      const data = await parseExcelThuNhap(f)
      if (data.length === 0) { setError('File không có dữ liệu hợp lệ hoặc thiếu cột MaNV'); return }
      setPreviewData(data)
    } catch (e) { setError(e.message) }
  }

  const handleCalculate = async () => {
    if (!previewData.length) return
    setCalculating(true)
    setError('')
    const computed = []
    for (const row of previewData) {
      // Tìm employee
      const emp = employees.find(e =>
        e.ma_nv.toLowerCase() === row.ma_nv.toLowerCase() ||
        (e.ma_so_thue && e.ma_so_thue === row.ma_so_thue)
      )
      if (!emp) {
        computed.push({ ...row, _error: `Không tìm thấy mã NV: ${row.ma_nv}` })
        continue
      }
      // Lấy NPT
      const { data: nptList } = await fetchDependents(emp.id)
      // Tính thuế
      const result = tinhThueTNCV({
        tongThuNhap: row.tong_thu_nhap || 0,
        khgChiuThue: row.khong_chiu_thue || 0,
        baoHiem: row.bao_hiem || 0,
        danhSachNPT: nptList || [],
        thang,
        nam,
      })
      computed.push({ ...result, employee_id: emp.id, ma_nv: emp.ma_nv, ho_ten: emp.ho_ten, don_vi: emp.don_vi, thang, nam })
    }
    setResults(computed)
    setCalculating(false)
  }

  const handleSave = async () => {
    setSaving(true)
    const { data: authData } = await supabase.auth.getUser()
    const records = results.filter(r => !r._error).map(r => ({
      employee_id: r.employee_id,
      thang: r.thang,
      nam: r.nam,
      tong_thu_nhap: r.tong_thu_nhap,
      khong_chiu_thue: r.khong_chiu_thue,
      bao_hiem: r.bao_hiem,
      thu_nhap_chiu_thue: r.thu_nhap_chiu_thue,
      giam_tru_ban_than: r.giam_tru_ban_than,
      so_nguoi_phu_thuoc: r.so_nguoi_phu_thuoc,
      giam_tru_npt: r.giam_tru_npt,
      thu_nhap_tinh_thue: r.thu_nhap_tinh_thue,
      thue_tncn: r.thue_tncn,
      user_id: authData?.user?.id,
    }))
    const { error } = await upsertRecords(records)
    if (error) setError('Lỗi lưu dữ liệu: ' + error.message)
    else setSaved(true)
    setSaving(false)
  }

  const handleExport = () => {
    if (!results.length) return
    const exportData = results.filter(r => !r._error).map(r => ({
      ma_nv: r.ma_nv, ho_ten: r.ho_ten,
      tong_thu_nhap: r.tong_thu_nhap,
      khong_chiu_thue: r.khong_chiu_thue,
      bao_hiem: r.bao_hiem,
      thu_nhap_chiu_thue: r.thu_nhap_chiu_thue,
      giam_tru_ban_than: r.giam_tru_ban_than,
      so_nguoi_phu_thuoc: r.so_nguoi_phu_thuoc,
      giam_tru_npt: r.giam_tru_npt,
      thu_nhap_tinh_thue: r.thu_nhap_tinh_thue,
      thue_tncn: r.thue_tncn,
    }))
    exportExcelBaoCaoThue(exportData, thang, nam)
  }

  const totalTax = results.filter(r => !r._error).reduce((s, r) => s + (r.thue_tncn || 0), 0)
  const totalIncome = results.filter(r => !r._error).reduce((s, r) => s + (r.tong_thu_nhap || 0), 0)

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="page-title">Tính thuế TNCN</h1>
          <p className="text-slate-400 text-sm mt-1">Import dữ liệu thu nhập và tính thuế hàng tháng</p>
        </div>
        <button onClick={downloadMauThuNhap} className="btn-secondary">
          <Download size={16} /> Tải file mẫu
        </button>
      </div>

      {/* Tháng/Năm selector */}
      <div className="glass-card p-5 mb-4">
        <h2 className="section-title mb-4">Chọn kỳ tính thuế</h2>
        <div className="flex gap-4 flex-wrap">
          <div>
            <label className="input-label">Tháng</label>
            <select id="select-thang" className="input-field w-32" value={thang} onChange={e => { setThang(+e.target.value); setResults([]); setSaved(false) }}>
              {Array.from({length:12},(_,i)=>i+1).map(m => <option key={m} value={m}>Tháng {m}</option>)}
            </select>
          </div>
          <div>
            <label className="input-label">Năm</label>
            <select id="select-nam" className="input-field w-28" value={nam} onChange={e => { setNam(+e.target.value); setResults([]); setSaved(false) }}>
              {[2022,2023,2024,2025,2026].map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
        </div>
      </div>

      {/* Upload */}
      <div className="glass-card p-5 mb-4">
        <h2 className="section-title mb-4">Import file Excel thu nhập</h2>
        <div
          className={`border-2 border-dashed rounded-xl p-8 text-center transition-all duration-200 cursor-pointer
            ${dragOver ? 'border-indigo-500 bg-indigo-500/10' : 'border-slate-600 hover:border-slate-500'}`}
          onDragOver={e => { e.preventDefault(); setDragOver(true) }}
          onDragLeave={() => setDragOver(false)}
          onDrop={e => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files[0]) }}
          onClick={() => document.getElementById('file-thu-nhap').click()}
        >
          <Upload size={32} className="mx-auto text-slate-400 mb-2" />
          <p className="text-slate-300 text-sm font-medium">{file ? file.name : 'Kéo thả hoặc click để chọn file'}</p>
          <p className="text-slate-500 text-xs mt-1">Cột: MaNV, HoTen, MaSoThue, TongThuNhap, KhgChiuThue, BaoHiem</p>
          <input id="file-thu-nhap" type="file" accept=".xlsx,.xls" className="hidden" onChange={e => handleFile(e.target.files[0])} />
        </div>

        {error && (
          <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/30 rounded-xl p-3 mt-4 text-red-400 text-sm">
            <AlertCircle size={15} className="shrink-0 mt-0.5" />{error}
          </div>
        )}

        {previewData.length > 0 && !results.length && (
          <div className="mt-4">
            <p className="text-sm text-slate-400 mb-2">Đã đọc <span className="text-white font-medium">{previewData.length}</span> dòng. Nhấn tính thuế để xử lý.</p>
            <button id="btn-tinh-thue" onClick={handleCalculate} disabled={calculating} className="btn-primary">
              {calculating ? <><Loader2 size={16} className="animate-spin" /> Đang tính...</> : <><Calculator size={16} /> Tính thuế tháng {thang}/{nam}</>}
            </button>
          </div>
        )}
      </div>

      {/* Results */}
      {results.length > 0 && (
        <div className="glass-card overflow-hidden mb-4 animate-slide-up">
          <div className="p-5 border-b border-slate-700/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="section-title">Kết quả tính thuế tháng {thang}/{nam}</h2>
              <div className="flex gap-4 mt-1">
                <span className="text-xs text-slate-400">Tổng thu nhập: <span className="text-white font-medium">{formatVND(totalIncome)}</span></span>
                <span className="text-xs text-slate-400">Tổng thuế: <span className="text-emerald-400 font-medium">{formatVND(totalTax)}</span></span>
              </div>
            </div>
            <div className="flex gap-2">
              <button id="btn-export" onClick={handleExport} className="btn-secondary"><Download size={16} /> Xuất Excel</button>
              {!saved ? (
                <button id="btn-luu-thue" onClick={handleSave} disabled={saving} className="btn-primary">
                  {saving ? <><Loader2 size={16} className="animate-spin" /> Đang lưu...</> : 'Lưu vào hệ thống'}
                </button>
              ) : (
                <span className="flex items-center gap-2 text-emerald-400 text-sm font-medium px-4">
                  <CheckCircle size={16} /> Đã lưu
                </span>
              )}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-700/50">
                  <th className="table-header">Mã NV</th>
                  <th className="table-header">Họ và tên</th>
                  <th className="table-header hidden md:table-cell">TN Chịu Thuế</th>
                  <th className="table-header hidden lg:table-cell">Số NPT</th>
                  <th className="table-header hidden lg:table-cell">TN Tính Thuế</th>
                  <th className="table-header">Thuế TNCN</th>
                  <th className="table-header text-center">Chi tiết</th>
                </tr>
              </thead>
              <tbody>
                {results.map((r, i) => (
                  <tr key={i} className="table-row">
                    <td className="table-cell font-mono text-indigo-400">{r.ma_nv}</td>
                    <td className="table-cell font-medium">{r.ho_ten || r._error}</td>
                    {r._error ? (
                      <td colSpan={4} className="table-cell text-red-400 text-xs"><AlertCircle size={12} className="inline mr-1" />{r._error}</td>
                    ) : (
                      <>
                        <td className="table-cell hidden md:table-cell">{formatVND(r.thu_nhap_chiu_thue)}</td>
                        <td className="table-cell hidden lg:table-cell text-center">
                          <span className="badge badge-blue">{r.so_nguoi_phu_thuoc}</span>
                        </td>
                        <td className="table-cell hidden lg:table-cell">{formatVND(r.thu_nhap_tinh_thue)}</td>
                        <td className="table-cell font-semibold text-emerald-400">{formatVND(r.thue_tncn)}</td>
                        <td className="table-cell text-center">
                          <button id={`btn-detail-${i}`} onClick={() => setDetailRecord({...r, employees:{ho_ten:r.ho_ten,ma_nv:r.ma_nv}})}
                            className="p-1.5 text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-lg transition-all">
                            <Eye size={15} />
                          </button>
                        </td>
                      </>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {detailRecord && <TaxDetailModal record={detailRecord} onClose={() => setDetailRecord(null)} />}
    </div>
  )
}
