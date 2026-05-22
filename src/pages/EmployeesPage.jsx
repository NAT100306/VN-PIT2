import { useState, useEffect } from 'react'
import { useEmployees } from '../hooks/useEmployees'
import { parseExcelNhanVien, downloadMauNhanVien } from '../utils/excelUtils'
import {
  Plus, Search, Upload, Download, Edit2, Trash2,
  Users, CheckCircle, XCircle, Loader2, X, AlertCircle, ChevronDown
} from 'lucide-react'

// ---- Employee Modal ----
function EmployeeModal({ employee, onClose, onSave }) {
  const isEdit = !!employee?.id
  const [form, setForm] = useState({
    ma_nv: employee?.ma_nv || '',
    ho_ten: employee?.ho_ten || '',
    don_vi: employee?.don_vi || '',
    ma_so_thue: employee?.ma_so_thue || '',
    so_cccd: employee?.so_cccd || '',
    da_nghi_viec: employee?.da_nghi_viec || false,
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.ma_nv.trim() || !form.ho_ten.trim()) {
      setError('Mã nhân viên và họ tên là bắt buộc')
      return
    }
    setSaving(true)
    const { error } = await onSave(form)
    if (error) setError(error.message || 'Có lỗi xảy ra')
    else onClose()
    setSaving(false)
  }

  return (
    <div className="modal-overlay animate-fade-in" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-content animate-slide-up">
        <div className="flex items-center justify-between p-6 border-b border-slate-700/50">
          <h2 className="section-title">{isEdit ? 'Cập nhật nhân viên' : 'Thêm nhân viên mới'}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/30 rounded-xl p-3 text-red-400 text-sm">
              <AlertCircle size={15} className="mt-0.5 shrink-0" />
              {error}
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="input-label">Mã nhân viên *</label>
              <input id="emp-manv" className="input-field" value={form.ma_nv} onChange={e => setForm({...form, ma_nv: e.target.value})} placeholder="NV001" required disabled={isEdit} />
            </div>
            <div>
              <label className="input-label">Họ và tên *</label>
              <input id="emp-hoten" className="input-field" value={form.ho_ten} onChange={e => setForm({...form, ho_ten: e.target.value})} placeholder="Nguyễn Văn An" required />
            </div>
          </div>
          <div>
            <label className="input-label">Đơn vị / Phòng ban</label>
            <input id="emp-donvi" className="input-field" value={form.don_vi} onChange={e => setForm({...form, don_vi: e.target.value})} placeholder="Phòng Kinh Doanh" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="input-label">Mã số thuế</label>
              <input id="emp-mst" className="input-field" value={form.ma_so_thue} onChange={e => setForm({...form, ma_so_thue: e.target.value})} placeholder="0123456789" />
            </div>
            <div>
              <label className="input-label">Số CCCD</label>
              <input id="emp-cccd" className="input-field" value={form.so_cccd} onChange={e => setForm({...form, so_cccd: e.target.value})} placeholder="001234567890" />
            </div>
          </div>
          <label className="flex items-center gap-3 cursor-pointer select-none p-3 rounded-xl hover:bg-slate-800/50 transition-colors">
            <input
              id="emp-nghi-viec"
              type="checkbox"
              checked={form.da_nghi_viec}
              onChange={e => setForm({...form, da_nghi_viec: e.target.checked})}
              className="w-4 h-4 rounded accent-indigo-500"
            />
            <span className="text-sm text-slate-300">Đã nghỉ việc</span>
          </label>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Hủy</button>
            <button id="btn-save-employee" type="submit" disabled={saving} className="btn-primary flex-1 justify-center">
              {saving ? <><Loader2 size={16} className="animate-spin" /> Đang lưu...</> : (isEdit ? 'Cập nhật' : 'Thêm mới')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ---- Import Modal ----
function ImportModal({ onClose, onImport }) {
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState([])
  const [importing, setImporting] = useState(false)
  const [error, setError] = useState('')
  const [dragOver, setDragOver] = useState(false)

  const handleFile = async (f) => {
    if (!f) return
    setFile(f)
    setError('')
    try {
      const data = await parseExcelNhanVien(f)
      setPreview(data.slice(0, 5))
      if (data.length === 0) setError('File không có dữ liệu hợp lệ hoặc thiếu cột MaNV, HoTen')
    } catch (e) { setError(e.message) }
  }

  const handleImport = async () => {
    if (!file) return
    setImporting(true)
    try {
      const data = await parseExcelNhanVien(file)
      await onImport(data)
      onClose()
    } catch (e) { setError(e.message) }
    setImporting(false)
  }

  return (
    <div className="modal-overlay animate-fade-in" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal-content animate-slide-up max-w-2xl">
        <div className="flex items-center justify-between p-6 border-b border-slate-700/50">
          <h2 className="section-title">Import nhân viên từ Excel</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X size={20} /></button>
        </div>
        <div className="p-6 space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-slate-400">Cột yêu cầu: <span className="text-indigo-400 font-mono">MaNV, HoTen</span> | Tùy chọn: <span className="font-mono text-slate-300">DonVi, MaSoThue, SoCCCD</span></p>
            <button onClick={downloadMauNhanVien} className="btn-secondary text-xs">
              <Download size={14} /> Tải file mẫu
            </button>
          </div>

          <div
            className={`border-2 border-dashed rounded-xl p-8 text-center transition-all duration-200 cursor-pointer
              ${dragOver ? 'border-indigo-500 bg-indigo-500/10' : 'border-slate-600 hover:border-slate-500'}`}
            onDragOver={e => { e.preventDefault(); setDragOver(true) }}
            onDragLeave={() => setDragOver(false)}
            onDrop={e => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files[0]) }}
            onClick={() => document.getElementById('import-nv-file').click()}
          >
            <Upload size={32} className="mx-auto text-slate-400 mb-2" />
            <p className="text-slate-300 text-sm font-medium">{file ? file.name : 'Kéo thả hoặc click để chọn file'}</p>
            <p className="text-slate-500 text-xs mt-1">Hỗ trợ: .xlsx, .xls</p>
            <input id="import-nv-file" type="file" accept=".xlsx,.xls" className="hidden" onChange={e => handleFile(e.target.files[0])} />
          </div>

          {error && (
            <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/30 rounded-xl p-3 text-red-400 text-sm">
              <AlertCircle size={15} className="shrink-0 mt-0.5" />{error}
            </div>
          )}

          {preview.length > 0 && (
            <div>
              <p className="text-xs text-slate-400 mb-2">Xem trước {preview.length} dòng đầu:</p>
              <div className="overflow-x-auto rounded-xl border border-slate-700/50">
                <table className="w-full text-xs">
                  <thead><tr>
                    {['Mã NV','Họ tên','Đơn vị','MST','CCCD'].map(h => (
                      <th key={h} className="table-header">{h}</th>
                    ))}
                  </tr></thead>
                  <tbody>
                    {preview.map((r, i) => (
                      <tr key={i} className="table-row">
                        <td className="table-cell font-mono">{r.ma_nv}</td>
                        <td className="table-cell">{r.ho_ten}</td>
                        <td className="table-cell">{r.don_vi}</td>
                        <td className="table-cell">{r.ma_so_thue}</td>
                        <td className="table-cell">{r.so_cccd}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button onClick={onClose} className="btn-secondary flex-1 justify-center">Hủy</button>
            <button id="btn-confirm-import" onClick={handleImport} disabled={!file || importing || !!error} className="btn-primary flex-1 justify-center">
              {importing ? <><Loader2 size={16} className="animate-spin" /> Đang import...</> : <><Upload size={16} /> Import</>}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ---- Main Page ----
export default function EmployeesPage() {
  const { employees, loading, createEmployee, updateEmployee, deleteEmployee } = useEmployees()
  const [search, setSearch] = useState('')
  const [filterDonVi, setFilterDonVi] = useState('')
  const [filterNghiViec, setFilterNghiViec] = useState('dang-lam')
  const [modal, setModal] = useState(null) // null | {type:'add'|'edit'|'import', data?}
  const [confirmDelete, setConfirmDelete] = useState(null)
  const [importError, setImportError] = useState('')

  const donViList = [...new Set(employees.map(e => e.don_vi).filter(Boolean))].sort()

  const filtered = employees.filter(e => {
    const matchSearch = !search || e.ho_ten.toLowerCase().includes(search.toLowerCase()) ||
      e.ma_nv.toLowerCase().includes(search.toLowerCase()) ||
      (e.ma_so_thue || '').includes(search)
    const matchDonVi = !filterDonVi || e.don_vi === filterDonVi
    const matchNghiViec = filterNghiViec === 'tat-ca' ? true :
      filterNghiViec === 'nghi-viec' ? e.da_nghi_viec : !e.da_nghi_viec
    return matchSearch && matchDonVi && matchNghiViec
  })

  const handleSave = async (form) => {
    if (modal?.data?.id) return updateEmployee(modal.data.id, form)
    return createEmployee(form)
  }

  const handleImport = async (data) => {
    setImportError('')
    let successCount = 0
    const errors = []
    for (const row of data) {
      const { _row, ...payload } = row
      const { error } = await createEmployee(payload)
      if (error) errors.push(`${row.ma_nv}: ${error.message}`)
      else successCount++
    }
    if (errors.length > 0) setImportError(`Import ${successCount} thành công. Lỗi: ${errors.slice(0,3).join('; ')}`)
  }

  const handleDelete = async () => {
    if (!confirmDelete) return
    await deleteEmployee(confirmDelete.id)
    setConfirmDelete(null)
  }

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="page-title">Quản lý nhân viên</h1>
          <p className="text-slate-400 text-sm mt-1">{filtered.length} nhân viên</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button id="btn-import-nv" onClick={() => setModal({type:'import'})} className="btn-secondary">
            <Upload size={16} /> Import Excel
          </button>
          <button id="btn-add-nv" onClick={() => setModal({type:'add'})} className="btn-primary">
            <Plus size={16} /> Thêm nhân viên
          </button>
        </div>
      </div>

      {importError && (
        <div className="flex items-start gap-2 bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4 mb-4 text-yellow-400 text-sm">
          <AlertCircle size={15} className="shrink-0 mt-0.5" />{importError}
        </div>
      )}

      {/* Filters */}
      <div className="glass-card p-4 mb-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            id="search-nv"
            className="input-field pl-9"
            placeholder="Tìm theo tên, mã NV, MST..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select id="filter-donvi" className="input-field sm:w-52" value={filterDonVi} onChange={e => setFilterDonVi(e.target.value)}>
          <option value="">Tất cả đơn vị</option>
          {donViList.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
        <select id="filter-nghi-viec" className="input-field sm:w-44" value={filterNghiViec} onChange={e => setFilterNghiViec(e.target.value)}>
          <option value="dang-lam">Đang làm việc</option>
          <option value="nghi-viec">Đã nghỉ việc</option>
          <option value="tat-ca">Tất cả</option>
        </select>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 size={28} className="animate-spin text-indigo-500" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <Users size={40} className="mx-auto mb-3 opacity-40" />
            <p>Không có nhân viên nào</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-700/50">
                  <th className="table-header">Mã NV</th>
                  <th className="table-header">Họ và tên</th>
                  <th className="table-header hidden md:table-cell">Đơn vị</th>
                  <th className="table-header hidden lg:table-cell">Mã số thuế</th>
                  <th className="table-header hidden lg:table-cell">CCCD</th>
                  <th className="table-header">Trạng thái</th>
                  <th className="table-header text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(emp => (
                  <tr key={emp.id} className="table-row">
                    <td className="table-cell font-mono text-indigo-400">{emp.ma_nv}</td>
                    <td className="table-cell font-medium">{emp.ho_ten}</td>
                    <td className="table-cell hidden md:table-cell text-slate-400">{emp.don_vi || '—'}</td>
                    <td className="table-cell hidden lg:table-cell font-mono text-slate-400">{emp.ma_so_thue || '—'}</td>
                    <td className="table-cell hidden lg:table-cell font-mono text-slate-400">{emp.so_cccd || '—'}</td>
                    <td className="table-cell">
                      {emp.da_nghi_viec
                        ? <span className="badge badge-red"><XCircle size={11} /> Nghỉ việc</span>
                        : <span className="badge badge-green"><CheckCircle size={11} /> Đang làm</span>
                      }
                    </td>
                    <td className="table-cell text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          id={`btn-edit-${emp.id}`}
                          onClick={() => setModal({type:'edit', data: emp})}
                          className="p-1.5 text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-lg transition-all"
                        >
                          <Edit2 size={15} />
                        </button>
                        <button
                          id={`btn-delete-${emp.id}`}
                          onClick={() => setConfirmDelete(emp)}
                          className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modals */}
      {(modal?.type === 'add' || modal?.type === 'edit') && (
        <EmployeeModal employee={modal.data} onClose={() => setModal(null)} onSave={handleSave} />
      )}
      {modal?.type === 'import' && (
        <ImportModal onClose={() => setModal(null)} onImport={handleImport} />
      )}

      {/* Delete confirm */}
      {confirmDelete && (
        <div className="modal-overlay animate-fade-in">
          <div className="glass-card p-6 max-w-sm w-full animate-slide-up">
            <h3 className="section-title mb-2">Xác nhận xóa</h3>
            <p className="text-slate-400 text-sm mb-6">
              Bạn có chắc muốn xóa nhân viên <span className="text-white font-medium">{confirmDelete.ho_ten}</span>?
              Thao tác này sẽ xóa toàn bộ dữ liệu liên quan (NPT, bản ghi thuế).
            </p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDelete(null)} className="btn-secondary flex-1 justify-center">Hủy</button>
              <button id="btn-confirm-delete" onClick={handleDelete} className="flex-1 justify-center bg-red-600 hover:bg-red-500 text-white font-semibold px-4 py-2 rounded-xl transition-all flex items-center gap-2 text-sm">
                <Trash2 size={15} /> Xóa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
