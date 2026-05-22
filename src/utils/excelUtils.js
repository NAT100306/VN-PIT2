import * as XLSX from 'xlsx'

/**
 * Parse file Excel nhân viên
 * Cột bắt buộc: MaNV, HoTen
 * Cột tùy chọn: DonVi, MaSoThue, SoCCCD
 */
export function parseExcelNhanVien(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result)
        const workbook = XLSX.read(data, { type: 'array' })
        const sheet = workbook.Sheets[workbook.SheetNames[0]]
        const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' })

        const result = rows.map((row, idx) => {
          // Normalize column names (case insensitive)
          const normalized = {}
          Object.keys(row).forEach(k => {
            normalized[k.toLowerCase().trim()] = row[k]
          })

          return {
            ma_nv: String(normalized['manv'] || normalized['ma_nv'] || normalized['mã nv'] || '').trim(),
            ho_ten: String(normalized['hoten'] || normalized['ho_ten'] || normalized['họ tên'] || '').trim(),
            don_vi: String(normalized['donvi'] || normalized['don_vi'] || normalized['đơn vị'] || '').trim(),
            ma_so_thue: String(normalized['masothue'] || normalized['ma_so_thue'] || normalized['mã số thuế'] || '').trim(),
            so_cccd: String(normalized['socccd'] || normalized['so_cccd'] || normalized['số cccd'] || normalized['cccd'] || '').trim(),
            _row: idx + 2,
          }
        }).filter(r => r.ma_nv && r.ho_ten)

        resolve(result)
      } catch (err) {
        reject(new Error('Không thể đọc file Excel: ' + err.message))
      }
    }
    reader.onerror = () => reject(new Error('Lỗi đọc file'))
    reader.readAsArrayBuffer(file)
  })
}

/**
 * Parse file Excel thu nhập tháng
 * Cột bắt buộc: MaNV, HoTen, TongThuNhap
 * Cột tùy chọn: MaSoThue, KhgChiuThue, BaoHiem
 */
export function parseExcelThuNhap(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result)
        const workbook = XLSX.read(data, { type: 'array' })
        const sheet = workbook.Sheets[workbook.SheetNames[0]]
        const rows = XLSX.utils.sheet_to_json(sheet, { defval: 0 })

        // Helper: tìm giá trị theo tên cột gần đúng
        const findVal = (row, keywords, isNum = false) => {
          for (const key of Object.keys(row)) {
            const k = key.toLowerCase().replace(/[\s_\-]/g, '')
            if (keywords.some(kw => k.includes(kw))) {
              return isNum ? (parseFloat(row[key]) || 0) : String(row[key]).trim()
            }
          }
          return isNum ? 0 : ''
        }

        const result = rows.map((row, idx) => ({
          ma_nv: findVal(row, ['manv', 'mã nv', 'mã nhân']),
          ho_ten: findVal(row, ['hoten', 'họ tên', 'họ và tên', 'tên']),
          ma_so_thue: findVal(row, ['masothue', 'mã số thuế', 'mst']),
          tong_thu_nhap: findVal(row, ['tongthu', 'thu nhập', 'total'], true),
          khong_chiu_thue: findVal(row, ['khgchiu', 'khong chiu', 'không chịu', 'kct'], true),
          bao_hiem: findVal(row, ['baohiem', 'bảo hiểm', 'bh'], true),
          _row: idx + 2,
        })).filter(r => r.ma_nv)

        resolve(result)
      } catch (err) {
        reject(new Error('Không thể đọc file Excel: ' + err.message))
      }
    }
    reader.onerror = () => reject(new Error('Lỗi đọc file'))
    reader.readAsArrayBuffer(file)
  })
}


/**
 * Xuất file Excel báo cáo thuế
 */
export function exportExcelBaoCaoThue(data, thang, nam) {
  const wsData = [
    [`BÁO CÁO THUẾ TNCN - THÁNG ${thang}/${nam}`],
    [],
    ['STT', 'Mã NV', 'Họ Tên', 'Tổng Thu Nhập', 'Không Chịu Thuế', 'Bảo Hiểm',
     'TN Chịu Thuế', 'Giảm Trừ BT', 'Số NPT', 'Giảm Trừ NPT', 'TN Tính Thuế', 'Thuế TNCN'],
    ...data.map((r, i) => [
      i + 1, r.ma_nv, r.ho_ten,
      r.tong_thu_nhap, r.khong_chiu_thue, r.bao_hiem,
      r.thu_nhap_chiu_thue, r.giam_tru_ban_than, r.so_nguoi_phu_thuoc,
      r.giam_tru_npt, r.thu_nhap_tinh_thue, r.thue_tncn
    ])
  ]

  const ws = XLSX.utils.aoa_to_sheet(wsData)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, `Thuế T${thang}-${nam}`)
  XLSX.writeFile(wb, `Thue_TNCN_T${String(thang).padStart(2,'0')}_${nam}.xlsx`)
}

/**
 * Tạo file Excel mẫu nhân viên
 */
export function downloadMauNhanVien() {
  const wsData = [
    ['MaNV', 'HoTen', 'DonVi', 'MaSoThue', 'SoCCCD'],
    ['NV001', 'Nguyễn Văn An', 'Phòng Kinh Doanh', '0123456789', '001234567890'],
    ['NV002', 'Trần Thị Bình', 'Phòng Kế Toán', '0987654321', '001234567891'],
  ]
  const ws = XLSX.utils.aoa_to_sheet(wsData)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'DanhSachNhanVien')
  XLSX.writeFile(wb, 'Mau_DanhSach_NhanVien.xlsx')
}

/**
 * Tạo file Excel mẫu thu nhập tháng
 */
export function downloadMauThuNhap() {
  const wsData = [
    ['MaNV', 'HoTen', 'MaSoThue', 'TongThuNhap', 'KhgChiuThue', 'BaoHiem'],
    ['NV001', 'Nguyễn Văn An', '0123456789', 25000000, 0, 1750000],
    ['NV002', 'Trần Thị Bình', '0987654321', 15000000, 500000, 1050000],
  ]
  const ws = XLSX.utils.aoa_to_sheet(wsData)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'ThuNhapThang')
  XLSX.writeFile(wb, 'Mau_ThuNhap_Thang.xlsx')
}
