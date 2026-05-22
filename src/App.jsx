import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './contexts/AuthContext'
import AuthGuard from './components/auth/AuthGuard'
import AppLayout from './components/layout/AppLayout'
import LoginPage from './pages/LoginPage'
import DashboardPage from './pages/DashboardPage'
import EmployeesPage from './pages/EmployeesPage'
import DependentsPage from './pages/DependentsPage'
import TaxPage from './pages/TaxPage'
import TaxHistoryPage from './pages/TaxHistoryPage'
import QuyetToanPage from './pages/QuyetToanPage'

function ProtectedLayout({ children }) {
  return (
    <AuthGuard>
      <AppLayout>{children}</AppLayout>
    </AuthGuard>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/" element={<ProtectedLayout><DashboardPage /></ProtectedLayout>} />
          <Route path="/nhan-vien" element={<ProtectedLayout><EmployeesPage /></ProtectedLayout>} />
          <Route path="/nguoi-phu-thuoc" element={<ProtectedLayout><DependentsPage /></ProtectedLayout>} />
          <Route path="/tinh-thue" element={<ProtectedLayout><TaxPage /></ProtectedLayout>} />
          <Route path="/lich-su" element={<ProtectedLayout><TaxHistoryPage /></ProtectedLayout>} />
          <Route path="/quyet-toan" element={<ProtectedLayout><QuyetToanPage /></ProtectedLayout>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
