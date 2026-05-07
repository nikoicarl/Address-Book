import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import PrivateRoute from './components/common/PrivateRoute';

// Pages
import Home           from './pages/Home';
import Login          from './pages/auth/Login';
import Register       from './pages/auth/Register';
import ForgotPassword from './pages/auth/ForgotPassword';
import Shop           from './pages/Shop';
import ProductDetail  from './pages/ProductDetail';
import VendorPublicProfile from './pages/VendorPublicProfile';
import Cart           from './pages/Cart';
import Checkout       from './pages/Checkout';
import OrderTracking  from './pages/OrderTracking';

// Customer portal
import CustomerDashboard from './pages/customer/Dashboard';
import CustomerOrders    from './pages/customer/Orders';
import AddressesPage     from './pages/customer/AddressesPage'; 

// Vendor portal
import VendorDashboard   from './pages/vendor/Dashboard';
import VendorProducts    from './pages/vendor/Products';
import VendorOrders      from './pages/vendor/Orders';
import VendorProductForm from './pages/vendor/VendorProductForm';
import VendorProfile     from './pages/vendor/VendorProfile';

// Driver portal
import DriverDashboard from './pages/driver/Dashboard';

// Community
import Community    from './pages/community/Community';
import RecipeDetail from './pages/community/RecipeDetail';

// Admin
import AdminDashboard from './pages/admin/Dashboard';

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <Routes>
          {/* Auth pages — full-screen, no shared navbar */}
          <Route path="/login"           element={<Login />} />
          <Route path="/register"        element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />

          {/* Public pages */}
          <Route path="/"            element={<Home />} />
          <Route path="/shop"        element={<Shop />} />
          <Route path="/shop/vendor/:vendorId" element={<VendorPublicProfile />} />
          <Route path="/shop/:id"    element={<ProductDetail />} />
          <Route path="/community"   element={<Community />} />
          <Route path="/community/recipes/:id" element={<RecipeDetail />} />

          {/* Protected — any authenticated user */}
          <Route element={<PrivateRoute />}>
            <Route path="/cart"       element={<Cart />} />
            <Route path="/checkout"   element={<Checkout />} />
            <Route path="/orders/:id" element={<OrderTracking />} />
          </Route>

          {/* Customer */}
          <Route element={<PrivateRoute roles={['customer']} />}>
            <Route path="/account"              element={<CustomerDashboard />} />
            <Route path="/account/orders"       element={<CustomerOrders />} />
            <Route path="/account/addresses"    element={<AddressesPage />} />  
          </Route>

          {/* Vendor */}
          <Route element={<PrivateRoute roles={['vendor']} />}>
            <Route path="/vendor"                      element={<VendorDashboard />} />
            <Route path="/vendor/profile"              element={<VendorProfile />} />
            <Route path="/vendor/:id/profile"          element={<VendorProfile />} />
            <Route path="/vendor/products"             element={<VendorProducts />} />
            <Route path="/vendor/products/new"         element={<VendorProductForm />} />
            <Route path="/vendor/products/:id/edit"    element={<VendorProductForm />} />
            <Route path="/vendor/orders"               element={<VendorOrders />} />
          </Route>

          {/* Driver */}
          <Route element={<PrivateRoute roles={['driver']} />}>
            <Route path="/driver" element={<DriverDashboard />} />
          </Route>

          {/* Admin */}
          <Route element={<PrivateRoute roles={['admin', 'super_admin']} />}>
            <Route path="/admin" element={<AdminDashboard />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>

        <ToastContainer position="top-right" autoClose={3500} hideProgressBar={false} />
      </CartProvider>
    </AuthProvider>
  );
}