import { useState, useEffect } from 'react'
import { useEmployees } from '../hooks/useEmployees'
import { useDependents } from '../hooks/useDependents'
import { nptDuocGiamTru } from '../lib/taxCalculator'
import {
  Plus, Search, Edit2, Trash2, UserCheck, X,
  AlertCircle, Loader2, ChevronDown, Calendar
} from 'lucide-react'

const MOI_QUAN_HE = ['Con', 'Vợ/Chồng', 'Bố/Mẹ', 'Bố/Mẹ vợ/chồng', 'Anh/Chị/Em', 'Khác']

const now = new Date()
const currentMonth = now.getMonth() + 1
const currentYear = now.getFullYear()

function thangNamToLabel(str) {
  if (!str) return 'Hiện tại'
  const [m, y] = str.split('/')
  return `${m}/${y}`
}

// ---- Dependent Modal ----
function DependentModal({ dependent, employeeId, onClose, onSave }) {
  const isEdit = !!dependent?.id
  const [form, setForm] = useState({
    employee_id: employeeId,
    ho_ten: dependent?.ho_ten || '',
    moi_quan_he: dependent?.moi_quan_he || MOI_QUAN_HE[0],
    ngay_sinh: dependent?.ngay_sinh || '',
    ma_so_thue: dependent?.ma_so_thue || '',
    so_cccd: dependent?.so_cccd || '',
    tu_thang_nam: dependent?.tu_thang_nam || `${String(currentMonth).padStart(2,'0')}/${currentYear}`,
    den_thang_nam: dependent?.den_thang_nam || '',
    khong_su_dung: dependent?.khong_su_dung || false,
  })
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!form.ho_ten.trim()) { setError('Họ tên là bắt buộc'); return }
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
          <h2 className="section-title">{isEdit ? 'Cập nhật người phụ thuộc' : 'Thêm người phụ thuộc'}</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white"><X size={20} /></button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/30 rounded-xl p-3 text-red-400 text-sm">
              <AlertCircle size={15} className="shrink-0 mt-0.5" />{error}
            </div>
          )}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="input-label">Họ và tên *</label>
              <input id="npt-hoten" className="input-field" value={form.ho_ten} onChange={e => setForm({...form, ho_ten: e.target.value})} placeholder="Nguyễn Văn B" required />
            </div>
            <div>
              <label className="input-label">Mối quan hệ</label>
              <select id="npt-quanhe" className="input-field" value={form.moi_quan_he} onChange={e => setForm({...form, moi_quan_he: e.target.value})}>
                {MOI_QUAN_HE.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="input-label">Ngày sinh</label>
              <input id="npt-ngaysinh" type="date" className="input-field" value={form.ngay_sinh} onChange={e => setForm({...form, ngay_sinh: e.target.value})} />
            </div>
            <div>
              <label className="input-label">Mã số thuế</label>
              <input id="npt-mst" className="input-field" value={form.ma_so_thue} onChange={e => setForm({...form, ma_so_thue: e.target.value})} placeholder="Nếu có" />
            </div>
          </div>
          <div>
            <label className="input-label">Số CCCD</label>
            <input id="npt-cccd" className="input-field" value={form.so_cccd} onChange={e => setForm({...form, so_cccd: e.target.value})} placeholder="001234567890" />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="input-label flex items-center gap-1"><Calendar size={13} /> Từ tháng/năm (MM/YYYY)</label>
              <input id="npt-tu" className="input-field" value={form.tu_thang_nam} onChange={e => setForm({...form, tu_thang_nam: e.target.value})} placeholder="01/2024" />
            </div>
            <div>
              <label className="input-label flex items-center gap-1"><Calendar size={13} /> Đến tháng/năm (MM/YYYY)</label>
              <input id="npt-den" className="input-field" value={form.den_thang_nam} onChange={e => setForm({...form, den_thang_nam: e.target.value})} placeholder="Để trống = chưa kết thúc" />
            </div>
          </div>
          <label className="flex items-center gap-3 cursor-pointer select-none p-3 rounded-xl hover:bg-slate-800/50 transition-colors">
            <input id="npt-khong-sd" type="checkbox" checked={form.khong_su_dung} onChange={e => setForm({...form, khong_su_dung: e.target.checked})} className="w-4 h-4 rounded accent-indigo-500" />
            <span className="text-sm text-slate-300">Không tính giảm trừ (tạm dừng)</span>
          </label>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} className="btn-secondary flex-1 justify-center">Hủy</button>
            <button id="btn-save-npt" type="submit" disabled={saving} className="btn-primary flex-1 justify-center">
              {saving ? <><Loader2 size={16} className="animate-spin" /> Đang lưu...</> : (isEdit ? 'Cập nhật' : 'Thêm mới')}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ---- Main Page ----
export default function DependentsPage() {
  const { employees } = useEmployees()
  const { dependents, loading, fetchAllDependents, createDependent, updateDependent, deleteDependent } = useDependents()
  const [selectedEmpId, setSelectedEmpId] = useState('')
  const [search, setSearch] = useState('')
  const [modal, setModal] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(null)

  useEffect(() => { fetchAllDependents() }, [])

  const activeEmployees = employees.filter(e => !e.da_nghi_viec)

  const filtered = dependents.filter(d => {
    const matchEmp = !selectedEmpId || d.employee_id === selectedEmpId
    const matchSearch = !search ||
      d.ho_ten.toLowerCase().includes(search.toLowerCase()) ||
      (d.so_cccd || '').includes(search)
    return matchEmp && matchSearch
  })

  const getEmpName = (id) => {
    const e = employees.find(e => e.id === id)
    return e ? `${e.ma_nv} - ${e.ho_ten}` : '—'
  }

  const handleSave = async (form) => {
    if (modal?.data?.id) return updateDependent(modal.data.id, form)
    return createDependent(form)
  }

  const handleDelete = async () => {
    if (!confirmDelete) return
    await deleteDependent(confirmDelete.id)
    setConfirmDelete(null)
  }

  const isActive = (npt) => nptDuocGiamTru(npt, currentMonth, currentYear)

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="page-title">Quản lý người phụ thuộc</h1>
          <p className="text-slate-400 text-sm mt-1">{filtered.length} người phụ thuộc</p>
        </div>
        <button
          id="btn-add-npt"
          onClick={() => setModal({type:'add', data: null})}
          className="btn-primary"
        >
          <Plus size={16} /> Thêm NPT
        </button>
      </div>

      {/* Filters */}
      <div className="glass-card p-4 mb-4 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input id="search-npt" className="input-field pl-9" placeholder="Tìm theo họ tên, CCCD..." value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <select id="filter-npt-emp" className="input-field sm:w-64" value={selectedEmpId} onChange={e => setSelectedEmpId(e.target.value)}>
          <option value="">Tất cả nhân viên</option>
          {activeEmployees.map(e => <option key={e.id} value={e.id}>{e.ma_nv} - {e.ho_ten}</option>)}
        </select>
      </div>

      {/* Table */}
      <div className="glass-card overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center py-16"><Loader2 size={28} className="animate-spin text-indigo-500" /></div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-16 text-slate-400">
            <UserCheck size={40} className="mx-auto mb-3 opacity-40" />
            <p>Không có người phụ thuộc nào</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-700/50">
                  <th className="table-header">Nhân viên</th>
                  <th className="table-header">Họ và tên NPT</th>
                  <th className="table-header hidden md:table-cell">Quan hệ</th>
                  <th className="table-header hidden lg:table-cell">Ngày sinh</th>
                  <th className="table-header hidden lg:table-cell">Thời gian giảm trừ</th>
                  <th className="table-header">Trạng thái</th>
                  <th className="table-header text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(npt => {
                  const active = isActive(npt)
                  return (
                    <tr key={npt.id} className="table-row">
                      <td className="table-cell text-xs text-slate-400">{getEmpName(npt.employee_id)}</td>
                      <td className="table-cell font-medium">{npt.ho_ten}</td>
                      <td className="table-cell hidden md:table-cell">
                        <span className="badge badge-blue">{npt.moi_quan_he || '—'}</span>
                      </td>
                      <td className="table-cell hidden lg:table-cell text-slate-400">
                        {npt.ngay_sinh ? new Date(npt.ngay_sinh).toLocaleDateString('vi-VN') : '—'}
                      </td>
                      <td className="table-cell hidden lg:table-cell text-xs text-slate-400">
                        {thangNamToLabel(npt.tu_thang_nam)} → {thangNamToLabel(npt.den_thang_nam)}
                      </td>
                      <td className="table-cell">
                        {npt.khong_su_dung
                          ? <span className="badge badge-yellow">Tạm dừng</span>
                          : active
                            ? <span className="badge badge-green">Đang tính</span>
                            : <span className="badge badge-red">Hết hạn</span>
                        }
                      </td>
                      <td className="table-cell text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button id={`btn-edit-npt-${npt.id}`} onClick={() => setModal({type:'edit', data: npt})}
                            className="p-1.5 text-slate-400 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-lg transition-all">
                            <Edit2 size={15} />
                          </button>
                          <button id={`btn-delete-npt-${npt.id}`} onClick={() => setConfirmDelete(npt)}
                            className="p-1.5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-all">
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modals */}
      {modal && (
        <DependentModal
          dependent={modal.data}
          employeeId={selectedEmpId || activeEmployees[0]?.id}
          onClose={() => setModal(null)}
          onSave={handleSave}
        />
      )}
      {confirmDelete && (
        <div className="modal-overlay animate-fade-in">
          <div className="glass-card p-6 max-w-sm w-full animate-slide-up">
            <h3 className="section-title mb-2">Xác nhận xóa</h3>
            <p className="text-slate-400 text-sm mb-6">
              Bạn có chắc muốn xóa người phụ thuộc <span className="text-white font-medium">{confirmDelete.ho_ten}</span>?
            </p>
            <div className="flex gap-3">
              <button onClick={() => setConfirmDelete(null)} className="btn-secondary flex-1 justify-center">Hủy</button>
              <button id="btn-confirm-delete-npt" onClick={handleDelete}
                className="flex-1 justify-center bg-red-600 hover:bg-red-500 text-white font-semibold px-4 py-2 rounded-xl transition-all flex items-center gap-2 text-sm">
                <Trash2 size={15} /> Xóa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
