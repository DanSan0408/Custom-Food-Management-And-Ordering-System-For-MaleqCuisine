import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import CustomerRegister from './pages/CustomerRegister';
import CustomerDashboard from './pages/CustomerDashboard';
import SuperAdminDashboard from './pages/SuperAdminDashboard';
import AddAdmin from './pages/AddAdmin';
import AdminDashboard from './pages/AdminDashboard'; // Import the new dashboard
import InviteAdmin from './pages/InviteAdmin';       // Import the new invite page
import CustomerOrderingSystem from './components/CustomerOrderingSystem';
import OrderTracking from './pages/OrderTracking';
import CustomerOrders from './pages/CustomerOrders';
import CompanyStoryPage from './pages/CompanyStoryPage';
import { OrderProvider } from './context/OrderContext';
import { PageTransitionProvider } from './context/PageTransitionContext';
import { AuthProvider, useAuth } from './context/AuthContext';

function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading, isAuthenticated } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] flex items-center justify-center text-sm text-[#24140B]/70">
        Verifying session…
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return <Navigate to="/" replace />;
  }

  return children;
}

function App() {
  return (
    <AuthProvider>
      <OrderProvider>
        <Router>
          <PageTransitionProvider>
            <Routes>
              <Route path="/" element={<Navigate to="/customer/dashboard" replace />} />
              
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<CustomerRegister />} />
              
              {/* Superadmin Routes */}
              <Route
                path="/superadmin/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['superadmin']}>
                    <SuperAdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/superadmin/add-admin"
                element={
                  <ProtectedRoute allowedRoles={['superadmin']}>
                    <AddAdmin />
                  </ProtectedRoute>
                }
              />

              {/* Admin & Staff Routes */}
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'superadmin', 'staff']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/invite"
                element={
                  <ProtectedRoute allowedRoles={['admin', 'superadmin', 'staff']}>
                    <InviteAdmin />
                  </ProtectedRoute>
                }
              />

              {/* Customer Routes */}
              <Route path="/customer/dashboard" element={<CustomerDashboard />} />
              <Route path="/customer/home" element={<Navigate to="/customer/dashboard" replace />} />
              <Route path="/customer/orders" element={<CustomerOrders />} />
              <Route path="/customer/order" element={<CustomerOrderingSystem />} />
              <Route path="/customer/story" element={<CompanyStoryPage />} />
              <Route path="/track-order" element={<OrderTracking />} />
              <Route path="/track-order/:trackingToken" element={<OrderTracking />} />
            </Routes>
          </PageTransitionProvider>
        </Router>
      </OrderProvider>
    </AuthProvider>
  );
}

export default App;
