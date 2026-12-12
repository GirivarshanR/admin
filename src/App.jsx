import { createBrowserRouter } from 'react-router-dom'
import AdminLayout from './layouts/AdminLayout.jsx'
import { NotFound } from './components/ScreenState.jsx'
import ProductList from './features/products/ProductList.jsx'
import ProductForm from './features/products/ProductForm.jsx'
import ProductDetail from './features/products/ProductDetail.jsx'
import InventoryTable from './features/inventory/InventoryTable.jsx'
import CategoryManager from './features/categories/CategoryManager.jsx'
import CollectionManager from './features/collections/CollectionManager.jsx'
import SectionsManager from './features/sections/SectionsManager.jsx'
import DesignList from './features/designs/DesignList.jsx'
import DesignDetail from './features/designs/DesignDetail.jsx'

import OrderList from './features/orders/OrderList.jsx'
import OrderCreate from './features/orders/OrderCreate.jsx'
import OrderDetail from './features/orders/OrderDetail.jsx'
import CustomOrderDetail from './features/orders/CustomOrderDetail.jsx'
import { CustomDraftEditor, CustomDrafts } from './features/orders/CustomDrafts.jsx'
import ReturnList from './features/returns/ReturnList.jsx'
import ReturnCreate from './features/returns/ReturnCreate.jsx'
import ReturnDetail from './features/returns/ReturnDetail.jsx'
import CustomRequestList from './features/custom-requests/CustomRequestList.jsx'
import CustomerList from './features/customers/CustomerList.jsx'
import CustomerDetail from './features/customers/CustomerDetail.jsx'

import ContentManager from './features/content/ContentManager.jsx'
import ContactMessages from './features/content/ContactMessages.jsx'
import CouponList from './features/coupons/CouponList.jsx'
import Settings from './features/settings/Settings.jsx'
import Dashboard from './features/dashboard/Dashboard.jsx'
import AdminUsers from './features/auth/AdminUsers.jsx'
import { LoginPage, PasswordPage, SignOutPage, signOutAdmin } from './features/auth/AuthPages.jsx'
import {
  AdminSession, RequireAdmin, RequireOwner, SessionLoading, loadAdminSession, sessionRouteId
} from './features/auth/AdminSession.jsx'

const productParent = { label: 'Products', path: '/products' }
const returnsParent = { label: 'Returns & Refunds', path: '/returns' }

const cmsRoutes = [
    { index: true, handle: { title: 'Dashboard' }, element: <Dashboard /> },
    { path: 'products', handle: { title: 'Products' }, element: <ProductList /> },
    { path: 'products/new', handle: { title: 'New product', parent: productParent }, element: <ProductForm /> },
    { path: 'products/:id', handle: { title: 'Product details', parent: productParent }, element: <ProductDetail /> },
    { path: 'products/:id/edit', handle: { title: 'Edit product', parent: productParent }, element: <ProductForm /> },
    { path: 'inventory', handle: { title: 'Inventory' }, element: <InventoryTable /> },
    { path: 'categories', handle: { title: 'Categories' }, element: <CategoryManager /> },
    { path: 'collections', handle: { title: 'Collections' }, element: <CollectionManager /> },
    { path: 'sections', handle: { title: 'Sections' }, element: <SectionsManager /> },
    { path: 'designs', handle: { title: 'Designs' }, element: <DesignList /> },
    { path: 'designs/:id', handle: { title: 'Design details', parent: { label: 'Designs', path: '/designs' } }, element: <DesignDetail /> },
    { path: 'orders', handle: { title: 'Orders' }, element: <OrderList /> },
    { path: 'orders/new', handle: { title: 'New order', parent: { label: 'Orders', path: '/orders' } }, element: <OrderCreate /> },
    { path: 'orders/custom-drafts', handle: { title: 'Custom drafts', parent: { label: 'Orders', path: '/orders' } }, element: <CustomDrafts /> },
    { path: 'orders/custom-drafts/new', handle: { title: 'New custom draft', parent: { label: 'Custom drafts', path: '/orders/custom-drafts' } }, element: <CustomDraftEditor /> },
    { path: 'orders/custom-drafts/:id', handle: { title: 'Custom draft', parent: { label: 'Custom drafts', path: '/orders/custom-drafts' } }, element: <CustomDraftEditor /> },
    { path: 'orders/custom/:id', handle: { title: 'Custom order details', parent: { label: 'Orders', path: '/orders' } }, element: <CustomOrderDetail /> },
    { path: 'orders/:id', handle: { title: 'Order details', parent: { label: 'Orders', path: '/orders' } }, element: <OrderDetail /> },
    { path: 'returns', handle: { title: 'Returns & Refunds' }, element: <ReturnList /> },
    { path: 'returns/new', handle: { title: 'New return', parent: returnsParent }, element: <ReturnCreate /> },
    { path: 'returns/custom/:id', handle: { title: 'Return details', parent: returnsParent }, element: <ReturnDetail local /> },
    { path: 'returns/:id', handle: { title: 'Return details', parent: returnsParent }, element: <ReturnDetail /> },
    { path: 'custom-requests', handle: { title: 'Custom requests' }, element: <CustomRequestList /> },
    { path: 'customers', handle: { title: 'Customers' }, element: <CustomerList /> },
    { path: 'customers/:id', handle: { title: 'Customer details', parent: { label: 'Customers', path: '/customers' } }, element: <CustomerDetail /> },
    { path: 'content', handle: { title: 'Storefront content' }, element: <ContentManager /> },
    { path: 'messages', handle: { title: 'Messages' }, element: <ContactMessages /> },
    { path: 'coupons', handle: { title: 'Coupons' }, element: <CouponList /> },
    { path: 'settings', handle: { title: 'Settings' }, element: <Settings /> },
    { path: 'users', handle: { title: 'Users' }, element: <RequireOwner><AdminUsers /></RequireOwner> },
    { path: '*', handle: { title: 'Page not found' }, element: <NotFound /> }
]

export const router = createBrowserRouter([{
  id: sessionRouteId,
  loader: loadAdminSession,
  shouldRevalidate: () => true,
  hydrateFallbackElement: <SessionLoading />,
  element: <AdminSession />,
  children: [
    { path: 'login', element: <LoginPage /> },
    { path: 'change-password', element: <PasswordPage /> },
    { path: 'logout', element: <SignOutPage />, action: signOutAdmin },
    { element: <RequireAdmin><AdminLayout /></RequireAdmin>, children: cmsRoutes }
  ]
}])
