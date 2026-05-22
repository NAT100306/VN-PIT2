/**
 * Tính thuế TNCN theo biểu thuế lũy tiến từng phần
 * Căn cứ: Luật Thuế TNCN + Nghị quyết 954/2020/UBTVQH14
 */

// Mức giảm trừ gia cảnh (đơn vị: VNĐ)
export const GIAM_TRU_BAN_THAN = 11_000_000   // 11 triệu/tháng
export const GIAM_TRU_NPT = 4_400_000          // 4.4 triệu/người phụ thuộc/tháng

// Biểu thuế lũy tiến (đơn vị: VNĐ)
export const BIEU_THUE = [
  { den: 5_000_000,  thue_suat: 0.05, thue_co_dinh: 0 },
  { den: 10_000_000, thue_suat: 0.10, thue_co_dinh: 250_000 },
  { den: 18_000_000, thue_suat: 0.15, thue_co_dinh: 750_000 },
  { den: 32_000_000, thue_suat: 0.20, thue_co_dinh: 1_950_000 },
  { den: 52_000_000, thue_suat: 0.25, thue_co_dinh: 4_750_000 },
  { den: 80_000_000, thue_suat: 0.30, thue_co_dinh: 9_750_000 },
  { den: Infinity,   thue_suat: 0.35, thue_co_dinh: 18_150_000 },
]

// Mốc dưới của từng bậc (để tính rút gọn)
const BAC_MOC = [0, 5_000_000, 10_000_000, 18_000_000, 32_000_000, 52_000_000, 80_000_000]

/**
 * Tính thuế TNCN theo phương pháp rút gọn
 * @param {number} thuNhapTinhThue - Thu nhập tính thuế (đã trừ giảm trừ)
 * @returns {number} Số thuế phải nộp
 */
export function tinhThueTheoLuyTien(thuNhapTinhThue) {
  if (thuNhapTinhThue <= 0) return 0

  for (let i = 0; i < BIEU_THUE.length; i++) {
    const bac = BIEU_THUE[i]
    if (thuNhapTinhThue <= bac.den) {
      return bac.thue_co_dinh + (thuNhapTinhThue - BAC_MOC[i]) * bac.thue_suat
    }
  }
  return 0
}

/**
 * Kiểm tra người phụ thuộc có được tính giảm trừ trong tháng/năm không
 * @param {Object} npt - Người phụ thuộc
 * @param {number} thang - Tháng cần kiểm tra (1-12)
 * @param {number} nam - Năm cần kiểm tra
 * @returns {boolean}
 */
export function nptDuocGiamTru(npt, thang, nam) {
  if (npt.khong_su_dung) return false

  const thangNamCan = nam * 100 + thang // YYYYMM dạng số

  // Parse tu_thang_nam: "MM/YYYY"
  if (npt.tu_thang_nam) {
    const parts = String(npt.tu_thang_nam).split('/')
    if (parts.length === 2) {
      const [tuThang, tuNam] = parts.map(Number)
      if (!isNaN(tuThang) && !isNaN(tuNam)) {
        if (tuNam * 100 + tuThang > thangNamCan) return false
      }
    }
  }

  // Parse den_thang_nam: "MM/YYYY" hoặc null (chưa kết thúc)
  if (npt.den_thang_nam) {
    const parts = String(npt.den_thang_nam).split('/')
    if (parts.length === 2) {
      const [denThang, denNam] = parts.map(Number)
      if (!isNaN(denThang) && !isNaN(denNam)) {
        if (denNam * 100 + denThang < thangNamCan) return false
      }
    }
  }

  return true
}

/**
 * Tính thuế TNCN đầy đủ cho một nhân viên trong một tháng
 * @param {Object} params
 * @param {number} params.tongThuNhap - Tổng thu nhập trong tháng
 * @param {number} params.khgChiuThue - Thu nhập không chịu thuế
 * @param {number} params.baoHiem - Tổng bảo hiểm bắt buộc
 * @param {Array}  params.danhSachNPT - Danh sách người phụ thuộc
 * @param {number} params.thang - Tháng tính thuế
 * @param {number} params.nam - Năm tính thuế
 * @returns {Object} Kết quả tính thuế chi tiết
 */
export function tinhThueTNCV(params) {
  const { tongThuNhap, khgChiuThue, baoHiem, danhSachNPT = [], thang, nam } = params

  // Bước 1: Thu nhập chịu thuế
  const thuNhapChiuThue = Math.max(0, tongThuNhap - (khgChiuThue || 0))

  // Bước 2: Đếm NPT được tính giảm trừ trong tháng này
  const nptDuocTinh = (danhSachNPT || []).filter(npt => nptDuocGiamTru(npt, thang, nam))
  const soNPT = nptDuocTinh.length

  // Bước 3: Tính tổng giảm trừ
  const giamTruBanThan = GIAM_TRU_BAN_THAN
  const giamTruNPT = soNPT * GIAM_TRU_NPT
  const tongGiamTru = giamTruBanThan + giamTruNPT + (baoHiem || 0)

  // Bước 4: Thu nhập tính thuế
  const thuNhapTinhThue = Math.max(0, thuNhapChiuThue - tongGiamTru)

  // Bước 5: Tính thuế
  const thueTNCN = tinhThueTheoLuyTien(thuNhapTinhThue)

  return {
    tong_thu_nhap: tongThuNhap,
    khong_chiu_thue: khgChiuThue || 0,
    bao_hiem: baoHiem || 0,
    thu_nhap_chiu_thue: thuNhapChiuThue,
    giam_tru_ban_than: giamTruBanThan,
    so_nguoi_phu_thuoc: soNPT,
    giam_tru_npt: giamTruNPT,
    thu_nhap_tinh_thue: thuNhapTinhThue,
    thue_tncn: Math.round(thueTNCN),
    npt_duoc_tinh: nptDuocTinh,
  }
}

/**
 * Tính thuế năm (dùng cho quyết toán)
 * Thu nhập năm áp dụng biểu thuế nhân 12 mốc
 */
export function tinhThueNam(thuNhapTinhThueNam) {
  const BIEU_THUE_NAM = [
    { den: 60_000_000,   thue_suat: 0.05, thue_co_dinh: 0 },
    { den: 120_000_000,  thue_suat: 0.10, thue_co_dinh: 3_000_000 },
    { den: 216_000_000,  thue_suat: 0.15, thue_co_dinh: 9_000_000 },
    { den: 384_000_000,  thue_suat: 0.20, thue_co_dinh: 23_400_000 },
    { den: 624_000_000,  thue_suat: 0.25, thue_co_dinh: 57_000_000 },
    { den: 960_000_000,  thue_suat: 0.30, thue_co_dinh: 117_000_000 },
    { den: Infinity,     thue_suat: 0.35, thue_co_dinh: 217_800_000 },
  ]
  const BAC_MOC_NAM = [0, 60_000_000, 120_000_000, 216_000_000, 384_000_000, 624_000_000, 960_000_000]

  if (thuNhapTinhThueNam <= 0) return 0

  for (let i = 0; i < BIEU_THUE_NAM.length; i++) {
    const bac = BIEU_THUE_NAM[i]
    if (thuNhapTinhThueNam <= bac.den) {
      return bac.thue_co_dinh + (thuNhapTinhThueNam - BAC_MOC_NAM[i]) * bac.thue_suat
    }
  }
  return 0
}

/**
 * Định dạng số tiền VNĐ
 */
export function formatVND(amount) {
  if (amount == null || isNaN(amount)) return '0 ₫'
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount)
}

/**
 * Xác định bậc thuế hiện tại
 */
export function xacDinhBacThue(thuNhapTinhThue) {
  for (let i = 0; i < BIEU_THUE.length; i++) {
    if (thuNhapTinhThue <= BIEU_THUE[i].den) return i + 1
  }
  return 7
}
