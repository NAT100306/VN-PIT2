import { useState, useEffect } from 'react'
import { useTaxRecords } from '../hooks/useTaxRecords'
import { useEmployees } from '../hooks/useEmployees'
import { tinhThueNam, formatVND, GIAM_TRU_BAN_THAN, GIAM_TRU_NPT } from '../lib/taxCalculator'
import { exportExcelBaoCaoThue } from '../utils/excelUtils'
import { BarChart3, Loader2, Download, AlertCircle, TrendingUp, TrendingDown, Minus } from 'lucide-react'

// ---- SettlementBarChart Component ----
function SettlementBarChart({ data = [] }) {
  const [animated, setAnimated] = useState(false)
  const [hoveredGroup, setHoveredGroup] = useState(null)

  useEffect(() => {
    setAnimated(false)
    const t = setTimeout(() => setAnimated(true), 100)
    return () => clearTimeout(t)
  }, [data])

  if (data.length === 0) return null

  const itemWidth = 85
  const padding = { top: 35, right: 30, bottom: 45, left: 65 }
  const height = 260
  
  // Calculate dynamic width based on employee count
  const width = Math.max(760, data.length * itemWidth + padding.left + padding.right)
  const plotWidth = width - padding.left - padding.right
  const plotHeight = height - padding.top - padding.bottom

  const maxVal = Math.max(
    ...data.map(d => Math.max(d.tong_thue_da_nop || 0, d.thue_phai_nop_nam || 0)),
    1_000_000
  )

  const groupWidth = plotWidth / data.length
  const barWidth = 15
  const barGap = 4

  const formatMillions = (val) => {
    if (val >= 1_000_000_000) return (val / 1_000_000_000).toFixed(1) + 'B'
    if (val >= 1_000_000) return (val / 1_000_000).toFixed(0) + 'M'
    if (val >= 1_000) return (val / 1_000).toFixed(0) + 'k'
    return val
  }

  const formatShort = (val) => {
    if (val === 0) return '0'
    if (val >= 1_000_000) return (val / 1_000_000).toFixed(1).replace('.0', '') + 'M'
    if (val >= 1_000) return (val / 1_000).toFixed(0) + 'k'
    return val.toString()
  }

  return (
    <div className="glass-card p-6 mb-6">
      <h3 className="section-title mb-6 flex items-center gap-2">
        <BarChart3 size={18} className="text-indigo-400" />
        Đối chiếu Thuế TNCN đã tạm nộp vs Quyết toán thực tế
      </h3>

      {/* Legend */}
      <div className="flex flex-wrap gap-x-6 gap-y-2 mb-6 text-xs font-semibold px-2">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded bg-gradient-to-br from-[#818cf8] to-[#4f46e5]" />
          <span className="text-slate-300">Thuế đã tạm nộp hàng tháng</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded bg-gradient-to-br from-[#fb923c] to-[#ea580c]" />
          <span className="text-slate-300">Thuế phải nộp thực tế (Cần nộp thêm)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded bg-gradient-to-br from-[#34d399] to-[#059669]" />
          <span className="text-slate-300">Thuế phải nộp thực tế (Được hoàn trả)</span>
        </div>
      </div>

      <div className="relative w-full overflow-x-auto pb-2 scrollbar-thin">
        <div style={{ width: `${width}px` }} className="relative select-none">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full">
            <defs>
              <linearGradient id="bar-paid" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#818cf8" />
                <stop offset="100%" stopColor="#4f46e5" />
              </linearGradient>
              <linearGradient id="bar-due-more" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#fb923c" />
                <stop offset="100%" stopColor="#ea580c" />
              </linearGradient>
              <linearGradient id="bar-due-refund" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#34d399" />
                <stop offset="100%" stopColor="#059669" />
              </linearGradient>
              <linearGradient id="bar-due-even" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#94a3b8" />
                <stop offset="100%" stopColor="#475569" />
              </linearGradient>
            </defs>

            {/* Grid lines */}
            {[0, 0.25, 0.5, 0.75, 1].map((p, i) => {
              const y = padding.top + p * plotHeight
              return (
                <line
                  key={i}
                  x1={padding.left}
                  y1={y}
                  x2={width - padding.right}
                  y2={y}
                  stroke="rgba(255, 255, 255, 0.04)"
                  strokeWidth="1"
                />
              )
            })}

            {/* Y Axis Labels */}
            {[0, 0.5, 1].map((p, i) => {
              const val = maxVal * (1 - p)
              const y = padding.top + p * plotHeight
              return (
                <text
                  key={i}
                  x={padding.left - 10}
                  y={y + 3}
                  fill="rgba(156, 163, 175, 0.6)"
                  fontSize="10"
                  textAnchor="end"
                  className="font-mono font-medium"
                >
                  {formatMillions(val)}
                </text>
              )
            })}

            {/* Render Groups and Bars */}
            {data.map((d, i) => {
              const groupCenterX = padding.left + i * groupWidth + groupWidth / 2
              const bar1X = groupCenterX - barWidth - barGap / 2
              const bar2X = groupCenterX + barGap / 2

              const h1 = animated ? ((d.tong_thue_da_nop || 0) / maxVal) * plotHeight : 0
              const y1 = height - padding.bottom - h1

              const h2 = animated ? ((d.thue_phai_nop_nam || 0) / maxVal) * plotHeight : 0
              const y2 = height - padding.bottom - h2

              const isMore = d.chenh_lech > 0
              const isLess = d.chenh_lech < 0

              const shortName = d.ho_ten && d.ho_ten.length > 12 ? d.ho_ten.substring(0, 11) + '…' : d.ho_ten

              return (
                <g key={d.employee_id}>
                  {/* Hover group background highlight */}
                  {hoveredGroup && hoveredGroup.employee_id === d.employee_id && (
                    <rect
                      x={padding.left + i * groupWidth + 4}
                      y={padding.top - 8}
                      width={groupWidth - 8}
                      height={plotHeight + 16}
                      fill="rgba(255, 255, 255, 0.02)"
                      rx="8"
                      className="pointer-events-none transition-all duration-300"
                    />
                  )}

                  {/* Bar 1 (Paid) */}
                  <rect
                    x={bar1X}
                    y={y1}
                    width={barWidth}
                    height={h1}
                    fill="url(#bar-paid)"
                    rx="3"
                    className="transition-all"
                    style={{
                      transition: 'all 0.8s cubic-bezier(0.16, 1, 0.3, 1)',
                      transitionDelay: `${i * 30}ms`
                    }}
                  />

                  {/* Bar 2 (Due) */}
                  <rect
                    x={bar2X}
                    y={y2}
                    width={barWidth}
                    height={h2}
                    fill={
                      isMore
                        ? 'url(#bar-due-more)'
                        : isLess
                          ? 'url(#bar-due-refund)'
                          : 'url(#bar-due-even)'
                    }
                    rx="3"
                    className="transition-all"
                    style={{
                      transition: 'all 0.8s cubic-bezier(0.16, 1, 0.3, 1)',
                      transitionDelay: `${i * 30 + 15}ms`
                    }}
                  />

                  {/* Short money labels on hover */}
                  {hoveredGroup && hoveredGroup.employee_id === d.employee_id && (
                    <>
                      {d.tong_thue_da_nop > 0 && (
                        <text
                          x={bar1X + barWidth / 2}
                          y={y1 - 6}
                          fill="#818cf8"
                          fontSize="10"
                          fontWeight="bold"
                          textAnchor="middle"
                          className="font-mono animate-fade-in"
                        >
                          {formatShort(d.tong_thue_da_nop)}
                        </text>
                      )}
                      {d.thue_phai_nop_nam > 0 && (
                        <text
                          x={bar2X + barWidth / 2}
                          y={y2 - 6}
                          fill={isMore ? '#fb923c' : isLess ? '#34d399' : '#94a3b8'}
                          fontSize="10"
                          fontWeight="bold"
                          textAnchor="middle"
                          className="font-mono animate-fade-in"
                        >
                          {formatShort(d.thue_phai_nop_nam)}
                        </text>
                      )}
                    </>
                  )}

                  {/* X Axis Labels */}
                  <text
                    x={groupCenterX}
                    y={height - 24}
                    fill={hoveredGroup && hoveredGroup.employee_id === d.employee_id ? '#ffffff' : 'rgba(243, 244, 246, 0.8)'}
                    fontSize="10"
                    fontWeight={hoveredGroup && hoveredGroup.employee_id === d.employee_id ? '700' : '600'}
                    textAnchor="middle"
                    className="font-sans transition-colors duration-200"
                  >
                    {shortName}
                  </text>
                  <text
                    x={groupCenterX}
                    y={height - 8}
                    fill={hoveredGroup && hoveredGroup.employee_id === d.employee_id ? '#818cf8' : 'rgba(156, 163, 175, 0.5)'}
                    fontSize="9"
                    fontWeight="bold"
                    textAnchor="middle"
                    className="font-mono transition-colors duration-200"
                  >
                    {d.ma_nv}
                  </text>

                  {/* Hover Trigger Box */}
                  <rect
                    x={padding.left + i * groupWidth}
                    y={padding.top}
                    width={groupWidth}
                    height={plotHeight}
                    fill="transparent"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredGroup({ ...d, index: i, x: groupCenterX })}
                    onMouseLeave={() => setHoveredGroup(null)}
                  />
                </g>
              )
            })}
          </svg>

          {/* Styled Floating Tooltip inside scrollable chart area */}
          {hoveredGroup && (
            <div 
              className="absolute z-10 p-3 bg-slate-950/95 border border-slate-700/80 rounded-xl shadow-2xl pointer-events-none text-xs space-y-1.5 backdrop-blur-md transition-all duration-200"
              style={{
                left: `${hoveredGroup.x}px`,
                top: '10px',
                transform: 'translateX(-50%)',
              }}
            >
              <div className="font-semibold text-white border-b border-slate-800 pb-1 flex items-center justify-between gap-6">
                <span>{hoveredGroup.ho_ten}</span>
                <span className="font-mono text-slate-500">{hoveredGroup.ma_nv}</span>
              </div>
              <div className="flex items-center justify-between gap-6 text-slate-300">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#818cf8]" /> Đã tạm nộp:
                </span>
                <span className="font-mono font-bold">{new Intl.NumberFormat('vi-VN').format(hoveredGroup.tong_thue_da_nop)} ₫</span>
              </div>
              <div className="flex items-center justify-between gap-6 text-slate-300">
                <span className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: hoveredGroup.chenh_lech > 0 ? '#fb923c' : hoveredGroup.chenh_lech < 0 ? '#34d399' : '#94a3b8' }} /> Quyết toán thực tế:
                </span>
                <span className="font-mono font-bold" style={{ color: hoveredGroup.chenh_lech > 0 ? '#fb923c' : hoveredGroup.chenh_lech < 0 ? '#34d399' : '#ffffff' }}>
                  {new Intl.NumberFormat('vi-VN').format(hoveredGroup.thue_phai_nop_nam)} ₫
                </span>
              </div>
              <div className="flex items-center justify-between gap-6 border-t border-slate-800/80 pt-1.5 font-medium">
                <span className="text-slate-400">Chênh lệch:</span>
                <span className="font-mono font-extrabold" style={{ color: hoveredGroup.chenh_lech > 0 ? '#fb923c' : hoveredGroup.chenh_lech < 0 ? '#34d399' : '#ffffff' }}>
                  {hoveredGroup.chenh_lech > 0 ? `+${new Intl.NumberFormat('vi-VN').format(hoveredGroup.chenh_lech)}` : new Intl.NumberFormat('vi-VN').format(hoveredGroup.chenh_lech)} ₫
                </span>
              </div>
              <div className="text-[10px] text-slate-500 font-semibold italic text-center mt-1">
                {hoveredGroup.chenh_lech > 0 ? 'Nhân sự cần nộp thêm' : hoveredGroup.chenh_lech < 0 ? 'Nhân sự được hoàn thuế' : 'Cân bằng nghĩa vụ thuế'}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export default function QuyetToanPage() {
  const [nam, setNam] = useState(new Date().getFullYear())
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(false)
  const { fetchQuyetToanNam } = useTaxRecords()
  const { employees } = useEmployees()

  const handleFetch = async () => {
    setLoading(true)
    const { data: records } = await fetchQuyetToanNam(nam)
    if (!records) { setLoading(false); return }

    // Group by employee
    const byEmp = {}
    records.forEach(r => {
      const empId = r.employee_id
      if (!byEmp[empId]) byEmp[empId] = {
        employee_id: empId,
        ho_ten: r.employees?.ho_ten,
        ma_nv: r.employees?.ma_nv,
        don_vi: r.employees?.don_vi,
        ma_so_thue: r.employees?.ma_so_thue,
        months: {},
        tong_thu_nhap: 0,
        tong_khong_chiu_thue: 0,
        tong_bao_hiem: 0,
        tong_giam_tru_bt: 0,
        tong_giam_tru_npt: 0,
        tong_thue_da_nop: 0,
      }
      byEmp[empId].months[r.thang] = r
      byEmp[empId].tong_thu_nhap += r.tong_thu_nhap || 0
      byEmp[empId].tong_khong_chiu_thue += r.khong_chiu_thue || 0
      byEmp[empId].tong_bao_hiem += r.bao_hiem || 0
      byEmp[empId].tong_giam_tru_bt += r.giam_tru_ban_than || 0
      byEmp[empId].tong_giam_tru_npt += r.giam_tru_npt || 0
      byEmp[empId].tong_thue_da_nop += r.thue_tncn || 0
    })

    // Tính quyết toán năm
    const result = Object.values(byEmp).map(emp => {
      const tnChiuThueNam = emp.tong_thu_nhap - emp.tong_khong_chiu_thue
      const tongGiamTruNam = emp.tong_bao_hiem + emp.tong_giam_tru_bt + emp.tong_giam_tru_npt
      const tnTinhThueNam = Math.max(0, tnChiuThueNam - tongGiamTruNam)
      const thuePhaINopNam = Math.round(tinhThueNam(tnTinhThueNam))
      const chenhLech = thuePhaINopNam - emp.tong_thue_da_nop
      const soThang = Object.keys(emp.months).length

      return {
        ...emp,
        so_thang: soThang,
        tn_chiu_thue_nam: tnChiuThueNam,
        tong_giam_tru_nam: tongGiamTruNam,
        tn_tinh_thue_nam: tnTinhThueNam,
        thue_phai_nop_nam: thuePhaINopNam,
        chenh_lech: chenhLech, // > 0: nộp thêm, < 0: hoàn thuế
      }
    }).sort((a, b) => a.ho_ten?.localeCompare(b.ho_ten || '', 'vi'))

    setData(result)
    setLoading(false)
  }

  const totalDaNop = data.reduce((s, r) => s + r.tong_thue_da_nop, 0)
  const totalPhaINop = data.reduce((s, r) => s + r.thue_phai_nop_nam, 0)
  const totalChenhLech = data.reduce((s, r) => s + r.chenh_lech, 0)

  const handleExport = () => {
    // Flatten to export format
    const exportData = data.map(r => ({
      ma_nv: r.ma_nv, ho_ten: r.ho_ten,
      tong_thu_nhap: r.tong_thu_nhap,
      khong_chiu_thue: r.tong_khong_chiu_thue,
      bao_hiem: r.tong_bao_hiem,
      thu_nhap_chiu_thue: r.tn_chiu_thue_nam,
      giam_tru_ban_than: r.tong_giam_tru_bt,
      so_nguoi_phu_thuoc: '-',
      giam_tru_npt: r.tong_giam_tru_npt,
      thu_nhap_tinh_thue: r.tn_tinh_thue_nam,
      thue_tncn: r.thue_phai_nop_nam,
    }))
    exportExcelBaoCaoThue(exportData, 'QT', nam)
  }

  return (
    <div className="animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="page-title">Quyết toán thuế năm</h1>
          <p className="text-slate-400 text-sm mt-1">Tổng hợp và đối chiếu thuế cả năm</p>
        </div>
        {data.length > 0 && (
          <button id="btn-export-qt" onClick={handleExport} className="btn-secondary">
            <Download size={16} /> Xuất Excel
          </button>
        )}
      </div>

      {/* Year selector */}
      <div className="glass-card p-5 mb-4">
        <div className="flex gap-4 items-end">
          <div>
            <label className="input-label">Năm quyết toán</label>
            <select id="qt-nam" className="input-field w-32" value={nam} onChange={e => { setNam(+e.target.value); setData([]) }}>
              {[2022,2023,2024,2025,2026].map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>
          <button id="btn-quyet-toan" onClick={handleFetch} disabled={loading} className="btn-primary">
            {loading ? <><Loader2 size={16} className="animate-spin" /> Đang tính...</> : <><BarChart3 size={16} /> Quyết toán năm {nam}</>}
          </button>
        </div>
      </div>

      {/* Summary stats */}
      {data.length > 0 && (
        <>
          <div className="grid grid-cols-3 gap-3 mb-4 animate-slide-up">
            <div className="glass-card p-4">
              <p className="text-xs text-slate-400 mb-1">Tổng thuế đã khấu trừ</p>
              <p className="text-lg font-bold text-white">{formatVND(totalDaNop)}</p>
            </div>
            <div className="glass-card p-4">
              <p className="text-xs text-slate-400 mb-1">Thuế phải nộp theo năm</p>
              <p className="text-lg font-bold text-white">{formatVND(totalPhaINop)}</p>
            </div>
            <div className={`glass-card p-4 ${totalChenhLech > 0 ? 'border-orange-500/30' : 'border-emerald-500/30'}`}>
              <p className="text-xs text-slate-400 mb-1">Chênh lệch</p>
              <p className={`text-lg font-bold ${totalChenhLech > 0 ? 'text-orange-400' : totalChenhLech < 0 ? 'text-emerald-400' : 'text-white'}`}>
                {totalChenhLech > 0 ? '+' : ''}{formatVND(totalChenhLech)}
              </p>
              <p className="text-xs text-slate-500 mt-0.5">
                {totalChenhLech > 0 ? 'Cần nộp thêm' : totalChenhLech < 0 ? 'Được hoàn thuế' : 'Cân bằng'}
              </p>
            </div>
          </div>

          <SettlementBarChart data={data} />

          <div className="glass-card overflow-hidden animate-slide-up">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-slate-700/50">
                    <th className="table-header">Mã NV</th>
                    <th className="table-header">Họ và tên</th>
                    <th className="table-header hidden md:table-cell">Số tháng</th>
                    <th className="table-header hidden lg:table-cell">Tổng thu nhập</th>
                    <th className="table-header hidden lg:table-cell">TN Tính Thuế Năm</th>
                    <th className="table-header">Thuế đã nộp</th>
                    <th className="table-header">Thuế phải nộp</th>
                    <th className="table-header">Chênh lệch</th>
                  </tr>
                </thead>
                <tbody>
                  {data.map(r => (
                    <tr key={r.employee_id} className="table-row">
                      <td className="table-cell font-mono text-indigo-400">{r.ma_nv}</td>
                      <td className="table-cell font-medium">{r.ho_ten}</td>
                      <td className="table-cell hidden md:table-cell text-center">
                        <span className="badge badge-blue">{r.so_thang}/12</span>
                      </td>
                      <td className="table-cell hidden lg:table-cell">{formatVND(r.tong_thu_nhap)}</td>
                      <td className="table-cell hidden lg:table-cell">{formatVND(r.tn_tinh_thue_nam)}</td>
                      <td className="table-cell">{formatVND(r.tong_thue_da_nop)}</td>
                      <td className="table-cell font-semibold">{formatVND(r.thue_phai_nop_nam)}</td>
                      <td className="table-cell font-bold">
                        <div className="flex items-center gap-1">
                          {r.chenh_lech > 0
                            ? <><TrendingUp size={13} className="text-orange-400" /><span className="text-orange-400">+{formatVND(r.chenh_lech)}</span></>
                            : r.chenh_lech < 0
                              ? <><TrendingDown size={13} className="text-emerald-400" /><span className="text-emerald-400">{formatVND(r.chenh_lech)}</span></>
                              : <><Minus size={13} className="text-slate-400" /><span className="text-slate-400">0</span></>
                          }
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-3 flex items-start gap-2 text-xs text-slate-500">
            <AlertCircle size={13} className="mt-0.5 shrink-0 text-indigo-400" />
            <span>Chênh lệch dương (+): nhân viên cần nộp thêm thuế. Âm (-): được hoàn thuế. Tính theo biểu thuế lũy tiến năm.</span>
          </div>
        </>
      )}
    </div>
  )
}
