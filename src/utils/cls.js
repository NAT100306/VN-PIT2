// Tailwind class helpers - shared UI patterns
export const cls = {
  // Cards
  glassCard: 'bg-slate-900/60 backdrop-blur-xl border border-slate-700/50 rounded-2xl',
  
  // Buttons
  btnPrimary: 'bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white font-semibold px-4 py-2 rounded-xl transition-all duration-200 shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/30 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0 flex items-center gap-2 text-sm',
  btnSecondary: 'bg-slate-700/80 hover:bg-slate-700 text-slate-200 font-medium px-4 py-2 rounded-xl transition-all duration-200 border border-slate-600/50 hover:border-slate-500 flex items-center gap-2 text-sm',
  btnDanger: 'bg-red-600/20 hover:bg-red-600 text-red-400 hover:text-white font-medium px-3 py-1.5 rounded-lg transition-all duration-200 border border-red-500/30 hover:border-red-500 flex items-center gap-1.5 text-sm',

  // Inputs
  inputField: 'bg-slate-800/80 border border-slate-600/60 text-slate-100 placeholder-slate-400 rounded-xl px-4 py-2.5 w-full text-sm focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 transition-all duration-200',
  inputLabel: 'block text-sm font-medium text-slate-300 mb-1.5',

  // Table
  tableHeader: 'bg-slate-800/80 text-slate-400 text-xs font-semibold uppercase tracking-wider px-4 py-3 text-left',
  tableCell: 'px-4 py-3 text-sm text-slate-200 border-b border-slate-800/60',
  tableRow: 'hover:bg-slate-800/40 transition-colors duration-150',

  // Badges
  badge: 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium',
  badgeGreen: 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/15 text-emerald-400 border border-emerald-500/20',
  badgeRed: 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-500/15 text-red-400 border border-red-500/20',
  badgeBlue: 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-500/15 text-blue-400 border border-blue-500/20',
  badgeYellow: 'inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-yellow-500/15 text-yellow-400 border border-yellow-500/20',

  // Sidebar
  sidebarItem: 'flex items-center gap-3 px-4 py-3 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80 transition-all duration-200 font-medium text-sm cursor-pointer',
  sidebarItemActive: 'flex items-center gap-3 px-4 py-3 rounded-xl text-white bg-gradient-to-r from-indigo-600/30 to-violet-600/20 border border-indigo-500/30 font-semibold text-sm',

  // Modal
  modalOverlay: 'fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4',
  modalContent: 'bg-slate-900/60 backdrop-blur-xl border border-slate-700/50 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl shadow-black/50',
}
