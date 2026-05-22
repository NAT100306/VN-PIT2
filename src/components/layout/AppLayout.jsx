import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import {
  Calculator, Users, UserCheck, FileText, BarChart3,
  LogOut, Menu, X, ChevronRight, ChevronLeft
} from 'lucide-react'

const navItems = [
  { path: '/', icon: BarChart3, label: 'Tổng quan' },
  { path: '/nhan-vien', icon: Users, label: 'Nhân viên' },
  { path: '/nguoi-phu-thuoc', icon: UserCheck, label: 'Người phụ thuộc' },
  { path: '/tinh-thue', icon: Calculator, label: 'Tính thuế TNCN' },
  { path: '/lich-su', icon: FileText, label: 'Lịch sử thuế' },
  { path: '/quyet-toan', icon: BarChart3, label: 'Quyết toán năm' },
]

export default function AppLayout({ children }) {
  const { user, signOut } = useAuth()
  const location = useLocation()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)

  const Sidebar = ({ mobile = false }) => {
    const isCollapsed = !mobile && collapsed

    return (
      <div className={`flex flex-col h-full ${mobile ? '' : 'py-4'} transition-all duration-300`}>
        {/* Logo */}
        <div className={`px-4 mb-8 flex items-center ${isCollapsed ? 'justify-center' : 'justify-between'}`}>
          {!isCollapsed && (
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-gradient-to-br from-indigo-600 to-violet-600 rounded-xl flex items-center justify-center shrink-0 shadow-lg shadow-indigo-500/30">
                <Calculator size={20} className="text-white" />
              </div>
              <div className="animate-fade-in whitespace-nowrap">
                <h1 className="text-base font-bold text-white leading-none">ThuếVN</h1>
                <p className="text-xs text-slate-500 mt-0.5">Tính thuế TNCN</p>
              </div>
            </div>
          )}

          {/* Toggle Button for Desktop */}
          {!mobile && (
            <button
              onClick={() => setCollapsed(!collapsed)}
              className="text-slate-400 hover:text-white transition-colors p-1.5 rounded-lg hover:bg-slate-800/80 shrink-0 cursor-pointer"
              title={isCollapsed ? 'Mở rộng Menu' : 'Thu nhỏ Menu'}
            >
              <Menu size={18} />
            </button>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 space-y-1">
          {!isCollapsed && (
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider px-3 mb-2 animate-fade-in">Menu</p>
          )}
          {navItems.map(item => {
            const active = location.pathname === item.path ||
              (item.path !== '/' && location.pathname.startsWith(item.path))
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => mobile && setSidebarOpen(false)}
                className={`${active ? 'sidebar-item-active' : 'sidebar-item'} ${isCollapsed ? 'justify-center px-0' : ''}`}
                title={isCollapsed ? item.label : undefined}
              >
                <item.icon size={18} className="shrink-0" />
                {!isCollapsed && <span className="animate-fade-in whitespace-nowrap">{item.label}</span>}
              </Link>
            )
          })}
        </nav>

        {/* User info */}
        <div className="px-3 mt-4">
          <div className="glass-card p-3">
            <div className={`flex items-center gap-2 ${isCollapsed ? 'justify-center' : ''}`}>
              <div className="w-8 h-8 bg-gradient-to-br from-indigo-500 to-violet-500 rounded-lg flex items-center justify-center text-white font-bold text-xs shrink-0">
                {user?.email?.[0]?.toUpperCase() || 'U'}
              </div>
              {!isCollapsed && (
                <div className="flex-1 min-w-0 animate-fade-in">
                  <p className="text-xs font-medium text-white truncate">{user?.email}</p>
                  <p className="text-xs text-slate-500">Kế toán</p>
                </div>
              )}
            </div>
            
            <button
              id="btn-signout"
              onClick={signOut}
              className={`w-full flex items-center gap-2 text-xs text-slate-400 hover:text-red-400 transition-colors py-1.5 px-2 rounded-lg hover:bg-red-500/10 mt-2 ${isCollapsed ? 'justify-center' : ''}`}
              title={isCollapsed ? 'Đăng xuất' : undefined}
            >
              <LogOut size={14} className="shrink-0" />
              {!isCollapsed && <span className="animate-fade-in whitespace-nowrap">Đăng xuất</span>}
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Desktop sidebar */}
      <aside className={`hidden lg:flex flex-col bg-slate-900/80 border-r border-slate-700/50 shrink-0 transition-all duration-300 ease-in-out ${collapsed ? 'w-20' : 'w-64'}`}>
        <Sidebar />
      </aside>

      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-72 h-full bg-slate-900 border-r border-slate-700/50 flex flex-col py-4">
            <button
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
              onClick={() => setSidebarOpen(false)}
            >
              <X size={20} />
            </button>
            <Sidebar mobile />
          </aside>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Mobile header */}
        <header className="lg:hidden flex items-center gap-3 px-4 py-3 bg-slate-900/80 border-b border-slate-700/50">
          <button
            id="btn-menu-toggle"
            onClick={() => setSidebarOpen(true)}
            className="text-slate-400 hover:text-white transition-colors"
          >
            <Menu size={22} />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-gradient-to-br from-indigo-600 to-violet-600 rounded-lg flex items-center justify-center">
              <Calculator size={16} className="text-white" />
            </div>
            <span className="font-bold text-white text-sm">ThuếVN</span>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          {children}
        </main>
      </div>
    </div>
  )
}
