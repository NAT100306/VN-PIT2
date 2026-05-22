import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { formatVND, xacDinhBacThue } from '../lib/taxCalculator'
import { Users, UserCheck, Calculator, TrendingUp, AlertCircle, Loader2, Calendar } from 'lucide-react'

// ---- TrendAreaChart Component ----
function TrendAreaChart({ data = [] }) {
  const width = 500
  const height = 220
  const padding = { top: 20, right: 50, bottom: 30, left: 55 }

  const maxIncome = Math.max(...data.map(d => d.tong_thu_nhap || 0), 10_000_000)
  const maxTax = Math.max(...data.map(d => d.thue_tncn || 0), 1_000_000)

  const chartWidth = width - padding.left - padding.right
  const chartHeight = height - padding.top - padding.bottom

  // Generate coordinate points for each month
  const pointsIncome = data.map((d, i) => {
    const x = padding.left + (i / 11) * chartWidth
    const y = height - padding.bottom - ((d.tong_thu_nhap || 0) / maxIncome) * chartHeight
    return { x, y, val: d.tong_thu_nhap || 0, month: d.thang }
  })

  const pointsTax = data.map((d, i) => {
    const x = padding.left + (i / 11) * chartWidth
    const y = height - padding.bottom - ((d.thue_tncn || 0) / maxTax) * chartHeight
    return { x, y, val: d.thue_tncn || 0, month: d.thang }
  })

  // Bezier curve helper
  const getBezierPath = (points) => {
    if (points.length === 0) return ''
    let d = `M ${points[0].x} ${points[0].y}`
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i]
      const p1 = points[i + 1]
      const cpX1 = p0.x + (p1.x - p0.x) / 3
      const cpY1 = p0.y
      const cpX2 = p0.x + 2 * (p1.x - p0.x) / 3
      const cpY2 = p1.y
      d += ` C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${p1.x} ${p1.y}`
    }
    return d
  }

  const pathIncome = getBezierPath(pointsIncome)
  const pathTax = getBezierPath(pointsTax)

  const areaIncome = pathIncome 
    ? `${pathIncome} L ${pointsIncome[pointsIncome.length - 1].x} ${height - padding.bottom} L ${pointsIncome[0].x} ${height - padding.bottom} Z`
    : ''
  const areaTax = pathTax 
    ? `${pathTax} L ${pointsTax[pointsTax.length - 1].x} ${height - padding.bottom} L ${pointsTax[0].x} ${height - padding.bottom} Z`
    : ''

  const formatMillions = (val) => {
    if (val >= 1_000_000_000) return (val / 1_000_000_000).toFixed(1) + 'B'
    if (val >= 1_000_000) return (val / 1_000_000).toFixed(0) + 'M'
    if (val >= 1_000) return (val / 1_000).toFixed(0) + 'k'
    return val
  }

  const [hoveredPoint, setHoveredPoint] = useState(null) // { x, y, month, income, tax }

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const mouseX = ((e.clientX - rect.left) / rect.width) * width
    
    // Find closest month index based on mouseX
    let closestIndex = 0
    let minDiff = Infinity
    for (let i = 0; i < 12; i++) {
      const x = padding.left + (i / 11) * chartWidth
      const diff = Math.abs(x - mouseX)
      if (diff < minDiff) {
        minDiff = diff
        closestIndex = i
      }
    }

    const pI = pointsIncome[closestIndex]
    const pT = pointsTax[closestIndex]
    
    setHoveredPoint({
      x: pI.x,
      yIncome: pI.y,
      yTax: pT.y,
      month: pI.month,
      income: pI.val,
      tax: pT.val
    })
  }

  return (
    <div className="relative w-full h-full">
      <svg 
        viewBox={`0 0 ${width} ${height}`} 
        className="w-full h-full select-none"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoveredPoint(null)}
      >
        {/* Gradients */}
        <defs>
          <linearGradient id="grad-income" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#818cf8" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#818cf8" stopOpacity="0.0" />
          </linearGradient>
          <linearGradient id="grad-tax" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#34d399" stopOpacity="0.3" />
            <stop offset="100%" stopColor="#34d399" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((p, i) => {
          const y = padding.top + p * chartHeight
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

        {/* X Axis Labels */}
        {data.map((d, i) => {
          const x = padding.left + (i / 11) * chartWidth
          return (
            <text
              key={i}
              x={x}
              y={height - 10}
              fill="rgba(156, 163, 175, 0.6)"
              fontSize="9"
              textAnchor="middle"
              className="font-medium"
            >
              T{d.thang}
            </text>
          )
        })}

        {/* Left Y Axis (Income) */}
        {[0, 0.5, 1].map((p, i) => {
          const val = maxIncome * (1 - p)
          const y = padding.top + p * chartHeight
          return (
            <text
              key={i}
              x={padding.left - 8}
              y={y + 3}
              fill="#818cf8"
              fontSize="9"
              textAnchor="end"
              className="font-mono font-medium"
            >
              {formatMillions(val)}
            </text>
          )
        })}

        {/* Right Y Axis (Tax) */}
        {[0, 0.5, 1].map((p, i) => {
          const val = maxTax * (1 - p)
          const y = padding.top + p * chartHeight
          return (
            <text
              key={i}
              x={width - padding.right + 8}
              y={y + 3}
              fill="#34d399"
              fontSize="9"
              textAnchor="start"
              className="font-mono font-medium"
            >
              {formatMillions(val)}
            </text>
          )
        })}

        {/* Render filled areas with fade-in */}
        {areaIncome && (
          <path
            d={areaIncome}
            fill="url(#grad-income)"
            className="animate-fade-in"
          />
        )}
        {areaTax && (
          <path
            d={areaTax}
            fill="url(#grad-tax)"
            className="animate-fade-in"
          />
        )}

        {/* Render paths with stroke animation */}
        {pathIncome && (
          <path
            d={pathIncome}
            fill="none"
            stroke="#818cf8"
            strokeWidth="2.5"
            strokeLinecap="round"
            style={{
              strokeDasharray: 2000,
              strokeDashoffset: 2000,
              animation: 'draw-path 2s cubic-bezier(0.16, 1, 0.3, 1) forwards'
            }}
          />
        )}
        {pathTax && (
          <path
            d={pathTax}
            fill="none"
            stroke="#34d399"
            strokeWidth="2.5"
            strokeLinecap="round"
            style={{
              strokeDasharray: 2000,
              strokeDashoffset: 2000,
              animation: 'draw-path 2s cubic-bezier(0.16, 1, 0.3, 1) forwards',
              animationDelay: '150ms'
            }}
          />
        )}

        {/* Interactive Hover Vertical Guide Line */}
        {hoveredPoint && (
          <line
            x1={hoveredPoint.x}
            y1={padding.top}
            x2={hoveredPoint.x}
            y2={height - padding.bottom}
            stroke="rgba(255, 255, 255, 0.15)"
            strokeWidth="1"
            strokeDasharray="4 4"
          />
        )}

        {/* Hover Points */}
        {hoveredPoint && (
          <>
            <circle
              cx={hoveredPoint.x}
              cy={hoveredPoint.yIncome}
              r="5"
              fill="#818cf8"
              stroke="#030712"
              strokeWidth="2"
            />
            <circle
              cx={hoveredPoint.x}
              cy={hoveredPoint.yTax}
              r="5"
              fill="#34d399"
              stroke="#030712"
              strokeWidth="2"
            />
          </>
        )}
      </svg>

      {/* Styled Interactive Tooltip */}
      {hoveredPoint && (
        <div 
          className="absolute z-10 p-3 bg-slate-950/95 border border-slate-700/80 rounded-xl shadow-2xl pointer-events-none text-xs space-y-1.5 backdrop-blur-md"
          style={{
            left: `${(hoveredPoint.x / width) * 100}%`,
            top: `${Math.min(hoveredPoint.yIncome, hoveredPoint.yTax) - 75}px`,
            transform: 'translateX(-50%)',
          }}
        >
          <p className="font-semibold text-white border-b border-slate-800 pb-1">Tháng {hoveredPoint.month}</p>
          <div className="flex items-center justify-between gap-6">
            <span className="flex items-center gap-1.5 text-slate-400">
              <span className="w-2 h-2 rounded-full bg-[#818cf8]" /> Lương:
            </span>
            <span className="font-mono font-bold text-[#e5e7eb]">{new Intl.NumberFormat('vi-VN').format(hoveredPoint.income)} ₫</span>
          </div>
          <div className="flex items-center justify-between gap-6">
            <span className="flex items-center gap-1.5 text-slate-400">
              <span className="w-2 h-2 rounded-full bg-[#34d399]" /> Thuế:
            </span>
            <span className="font-mono font-bold text-[#34d399]">{new Intl.NumberFormat('vi-VN').format(hoveredPoint.tax)} ₫</span>
          </div>
        </div>
      )}
    </div>
  )
}

// ---- TaxBracketDonutChart Component ----
function TaxBracketDonutChart({ data = [], total = 0 }) {
  const size = 160
  const strokeWidth = 12
  const radius = 60
  const cx = size / 2
  const cy = size / 2
  const circ = 2 * Math.PI * radius // 376.99

  let accumulatedOffset = 0
  const hasData = total > 0

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6 w-full py-2">
      {/* Circle Graphic */}
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg viewBox={`0 0 ${size} ${size}`} className="w-full h-full transform -rotate-90">
          {/* Background circle */}
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="transparent"
            stroke="rgba(255, 255, 255, 0.04)"
            strokeWidth={strokeWidth}
          />

          {hasData ? (
            data.map((item, idx) => {
              const p = item.so_luong / total
              const strokeLength = p * circ
              const strokeOffset = accumulatedOffset
              accumulatedOffset -= strokeLength

              if (item.so_luong === 0) return null

              return (
                <circle
                  key={idx}
                  cx={cx}
                  cy={cy}
                  r={radius}
                  fill="transparent"
                  stroke={item.color}
                  strokeWidth={strokeWidth}
                  strokeDasharray={`${strokeLength} ${circ}`}
                  strokeDashoffset={strokeOffset}
                  strokeLinecap="round"
                  style={{
                    transition: 'stroke-dasharray 1s ease-out, stroke-dashoffset 1s ease-out'
                  }}
                />
              )
            })
          ) : (
            <circle
              cx={cx}
              cy={cy}
              r={radius}
              fill="transparent"
              stroke="rgba(156, 163, 175, 0.15)"
              strokeWidth={strokeWidth}
            />
          )}
        </svg>

        {/* Center label */}
        <div className="absolute inset-0 flex flex-col justify-center items-center text-center">
          <span className="text-xl font-extrabold text-white leading-none font-mono">{total}</span>
          <span className="text-[9px] text-slate-500 font-bold uppercase tracking-wider mt-1">Nhân sự</span>
        </div>
      </div>

      {/* Legends */}
      <div className="flex-1 w-full space-y-2">
        {data.filter(d => d.so_luong > 0 || !hasData).slice(0, 5).map((item, idx) => {
          const pct = total ? ((item.so_luong / total) * 100).toFixed(0) : 0
          return (
            <div key={idx} className="flex items-center justify-between text-xs py-0.5">
              <div className="flex items-center gap-2 text-slate-400">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                <span className="font-medium text-slate-300">{item.ten}</span>
              </div>
              <span className="font-mono font-bold text-white bg-slate-800/40 px-2 py-0.5 rounded border border-slate-700/20">
                {hasData ? `${item.so_luong} (${pct}%)` : '0'}
              </span>
            </div>
          )
        })}
        {data.filter(d => d.so_luong > 0).length > 5 && (
          <div className="text-[10px] text-slate-500 font-semibold italic text-right pr-2">
            + {data.filter(d => d.so_luong > 0).length - 5} bậc khác
          </div>
        )}
      </div>
    </div>
  )
}

export default function DashboardPage() {
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [activeCardIndex, setActiveCardIndex] = useState(null)
  const now = new Date()
  const currentMonth = now.getMonth() + 1
  const currentYear = now.getFullYear()

  useEffect(() => {
    fetchStats()
  }, [])

  const fetchStats = async () => {
    setLoading(true)
    try {
      const [empRes, deptRes, taxRes] = await Promise.all([
        supabase.from('employees').select('id, da_nghi_viec'),
        supabase.from('dependents').select('id, khong_su_dung'),
        supabase.from('tax_records')
          .select('thue_tncn, tong_thu_nhap, thu_nhap_tinh_thue, thang, nam')
          .eq('nam', currentYear),
      ])

      const totalEmp = (empRes.data || []).filter(e => !e.da_nghi_viec).length
      const totalDept = (deptRes.data || []).filter(d => !d.khong_su_dung).length

      // Lọc các bản ghi của tháng hiện hành
      const currentMonthRecords = (taxRes.data || []).filter(r => r.thang === currentMonth)
      const taxThisMonth = currentMonthRecords.reduce((s, r) => s + (r.thue_tncn || 0), 0)
      const incomeThisMonth = currentMonthRecords.reduce((s, r) => s + (r.tong_thu_nhap || 0), 0)

      // Nhóm dữ liệu theo 12 tháng cho Trend Area Chart
      const monthlyData = Array.from({ length: 12 }, (_, i) => ({
        thang: i + 1,
        tong_thu_nhap: 0,
        thue_tncn: 0,
      }))
      
      ;(taxRes.data || []).forEach(r => {
        if (r.thang >= 1 && r.thang <= 12) {
          monthlyData[r.thang - 1].tong_thu_nhap += r.tong_thu_nhap || 0
          monthlyData[r.thang - 1].thue_tncn += r.thue_tncn || 0
        }
      })

      // Phân bổ bậc thuế của nhân viên trong tháng hiện hành cho Donut Chart
      const bracketCounts = Array.from({ length: 7 }, (_, i) => ({
        bac: i + 1,
        ten: `Bậc ${i + 1}`,
        so_luong: 0,
        color: ['#38bdf8', '#818cf8', '#a78bfa', '#c084fc', '#f472b6', '#fb7185', '#f43f5e'][i],
      }))

      currentMonthRecords.forEach(r => {
        const bac = xacDinhBacThue(r.thu_nhap_tinh_thue || 0)
        if (bac >= 1 && bac <= 7) {
          bracketCounts[bac - 1].so_luong += 1
        }
      })

      setStats({
        totalEmp,
        totalDept,
        taxThisMonth,
        incomeThisMonth,
        taxCount: currentMonthRecords.length,
        monthlyData,
        bracketCounts,
      })
    } catch (e) {
      console.error(e)
    }
    setLoading(false)
  }

  const statCards = stats ? [
    {
      label: 'Nhân viên đang làm việc',
      value: stats.totalEmp.toLocaleString('vi-VN'),
      icon: Users,
      color: 'from-blue-600 to-indigo-600',
      shadow: 'shadow-blue-500/20',
      unit: 'người',
    },
    {
      label: 'Người phụ thuộc',
      value: stats.totalDept.toLocaleString('vi-VN'),
      icon: UserCheck,
      color: 'from-violet-600 to-purple-600',
      shadow: 'shadow-violet-500/20',
      unit: 'người',
    },
    {
      label: `Thuế TNCN tháng ${currentMonth}/${currentYear}`,
      value: formatVND(stats.taxThisMonth),
      icon: Calculator,
      color: 'from-emerald-600 to-teal-600',
      shadow: 'shadow-emerald-500/20',
      unit: `${stats.taxCount} NV đã nhập`,
    },
    {
      label: `Tổng thu nhập tháng ${currentMonth}/${currentYear}`,
      value: formatVND(stats.incomeThisMonth),
      icon: TrendingUp,
      color: 'from-orange-600 to-amber-600',
      shadow: 'shadow-orange-500/20',
      unit: `${stats.taxCount} NV đã nhập`,
    },
  ] : []

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="mb-8">
        <h1 className="page-title mb-1">Tổng quan</h1>
        <p className="text-slate-400 text-sm flex items-center gap-2">
          <Calendar size={14} />
          Tháng {currentMonth}/{currentYear}
        </p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 size={32} className="animate-spin text-indigo-500" />
        </div>
      ) : (
        <>
          {/* Stat cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-14">
            {statCards.map((card, i) => {
              const isActive = activeCardIndex === i
              return (
                <div 
                  key={i} 
                  onClick={() => setActiveCardIndex(isActive ? null : i)}
                  className={`stat-card animate-slide-up cursor-pointer select-none transition-all duration-300 hover:scale-[1.02] hover:-translate-y-0.5 ${isActive ? 'ring-2 ring-indigo-500/50 shadow-lg shadow-indigo-500/5 border-slate-600/50 bg-slate-900/60' : 'hover:border-slate-700/80'}`}
                  style={{ animationDelay: `${i * 60}ms` }}
                  title="Click để xem giải thích chi tiết"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className={`w-11 h-11 bg-gradient-to-br ${card.color} rounded-xl flex items-center justify-center shadow-lg ${card.shadow}`}>
                      <card.icon size={22} className="text-white" />
                    </div>
                    <span className="text-xs text-slate-500 bg-slate-800 px-2 py-1 rounded-lg">{card.unit}</span>
                  </div>
                  <p className="text-2xl font-bold text-white mb-1">{card.value}</p>
                  <p className="text-sm text-slate-400">{card.label}</p>
                </div>
              )
            })}
          </div>

          {/* Interactive Card Detail Panel */}
          {activeCardIndex !== null && (
            <div className="glass-card p-6 mb-8 animate-slide-down border-l-4 border-l-indigo-500 bg-gradient-to-r from-slate-900/95 to-indigo-950/20 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/5 rounded-full blur-2xl pointer-events-none" />
              <button 
                onClick={() => setActiveCardIndex(null)}
                className="absolute top-4 right-4 text-slate-400 hover:text-white text-xs bg-slate-800/80 hover:bg-slate-700 px-2 py-1 rounded-md cursor-pointer transition-colors"
              >
                Đóng
              </button>
              {activeCardIndex === 0 && (
                <div className="animate-fade-in">
                  <h3 className="text-sm font-semibold text-indigo-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                    <Users size={16} /> Chi tiết Nhân viên đang làm việc
                  </h3>
                  <p className="text-slate-300 text-sm leading-relaxed">
                    Tổng số nhân viên chính thức trong hệ thống đang làm việc và chưa kết thúc hợp đồng lao động. Chỉ số này giúp bộ phận nhân sự kiểm soát số lượng nhân sự hiện hành phục vụ cho công tác chấm công và tính lương tháng.
                  </p>
                </div>
              )}
              {activeCardIndex === 1 && (
                <div className="animate-fade-in">
                  <h3 className="text-sm font-semibold text-violet-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                    <UserCheck size={16} /> Chi tiết Người phụ thuộc
                  </h3>
                  <p className="text-slate-300 text-sm leading-relaxed">
                    Tổng số lượng người phụ thuộc (con cái, cha mẹ, người thân không có khả năng lao động...) được đăng ký hợp pháp của các nhân viên. Mỗi người phụ thuộc hợp lệ sẽ giúp giảm trừ <strong>4.400.000 ₫/tháng</strong> trực tiếp vào thu nhập trước thuế của nhân viên đó.
                  </p>
                </div>
              )}
              {activeCardIndex === 2 && (
                <div className="animate-fade-in">
                  <h3 className="text-sm font-semibold text-emerald-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                    <Calculator size={16} /> Chi tiết Thuế TNCN
                  </h3>
                  <p className="text-slate-300 text-sm leading-relaxed">
                    Tổng nghĩa vụ thuế thu nhập cá nhân phải nộp vào Ngân sách Nhà nước của toàn doanh nghiệp trong tháng <strong>{currentMonth}/{currentYear}</strong>. Số liệu này được tổng hợp tự động dựa trên bảng tính lương và các khoản giảm trừ gia cảnh của tất cả nhân sự đã chạy tính thuế.
                  </p>
                </div>
              )}
              {activeCardIndex === 3 && (
                <div className="animate-fade-in">
                  <h3 className="text-sm font-semibold text-orange-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                    <TrendingUp size={16} /> Chi tiết Tổng thu nhập
                  </h3>
                  <p className="text-slate-300 text-sm leading-relaxed">
                    Tổng toàn bộ các khoản thu nhập trước thuế (bao gồm lương cơ bản, phụ cấp độc hại, phụ cấp trách nhiệm, tiền thưởng, tiền tăng ca...) của toàn thể người lao động trong tháng <strong>{currentMonth}/{currentYear}</strong>. Đây là cơ sở dữ liệu gốc để áp dụng tính toán giảm trừ gia cảnh và bảo hiểm trước khi xác định mức thuế TNCN.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Charts section */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8 animate-slide-up" style={{ animationDelay: '120ms' }}>
            <div className="lg:col-span-2 glass-card p-6 flex flex-col">
              <h3 className="section-title mb-4 flex items-center gap-2">
                <TrendingUp size={18} className="text-indigo-400" />
                Xu hướng Thu nhập & Thuế TNCN năm {currentYear}
              </h3>
              <div className="flex-1 min-h-[240px] relative">
                <TrendAreaChart data={stats.monthlyData} />
              </div>
            </div>
            <div className="glass-card p-6 flex flex-col">
              <h3 className="section-title mb-4 flex items-center gap-2">
                <Users size={18} className="text-violet-400" />
                Cơ cấu bậc thuế tháng {currentMonth}/{currentYear}
              </h3>
              <div className="flex-1 flex flex-col justify-center items-center">
                <TaxBracketDonutChart data={stats.bracketCounts} total={stats.taxCount} />
              </div>
            </div>
          </div>

          {/* Info panel */}
          <div className="glass-card p-8" style={{ marginTop: '20px' }}>
            <h2 className="section-title mb-6 flex items-center gap-2.5">
              <AlertCircle size={20} className="text-indigo-400" />
              Thông tin quy định thuế TNCN hiện hành
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
              <div>
                <h3 className="text-sm font-semibold text-indigo-400 uppercase tracking-wider mb-4">Mức giảm trừ gia cảnh</h3>
                <div className="space-y-3">
                  <div className="flex justify-between items-center py-3 border-b border-slate-700/40">
                    <span className="text-sm text-slate-300 font-medium">Bản thân người nộp thuế</span>
                    <span className="text-sm font-semibold text-white">11.000.000 ₫/tháng</span>
                  </div>
                  <div className="flex justify-between items-center py-3 border-b border-slate-700/40">
                    <span className="text-sm text-slate-300 font-medium">Mỗi người phụ thuộc</span>
                    <span className="text-sm font-semibold text-white">4.400.000 ₫/tháng</span>
                  </div>
                </div>
                <p className="text-xs text-slate-500 mt-3 font-medium">Theo Nghị quyết số 954/2020/UBTVQH14</p>
              </div>
              <div>
                <h3 className="text-sm font-semibold text-indigo-400 uppercase tracking-wider mb-4">Biểu thuế lũy tiến từng phần (Tháng)</h3>
                <div className="space-y-2">
                  {[
                    ['Đến 5 triệu', '5%'],
                    ['Trên 5 - 10 triệu', '10%'],
                    ['Trên 10 - 18 triệu', '15%'],
                    ['Trên 18 - 32 triệu', '20%'],
                    ['Trên 32 - 52 triệu', '25%'],
                    ['Trên 52 - 80 triệu', '30%'],
                    ['Trên 80 triệu', '35%'],
                  ].map(([range, rate]) => (
                    <div key={range} className="flex justify-between items-center py-2 border-b border-slate-700/20 last:border-b-0">
                      <span className="text-sm text-slate-300 font-medium">{range}</span>
                      <span className="badge badge-blue font-mono text-xs px-2.5 py-0.5">{rate}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
