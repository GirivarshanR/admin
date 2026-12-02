import { createBrowserRouter } from 'react-router-dom'
import AdminLayout from './layouts/AdminLayout.jsx'
import { NotFound } from './components/ScreenState.jsx'
import ProductList from './features/products/ProductList.jsx'
import ProductForm from './features/products/ProductForm.jsx'
import InventoryTable from './features/inventory/InventoryTable.jsx'
import CategoryManager from './features/categories/CategoryManager.jsx'
import CollectionManager from './features/collections/CollectionManager.jsx'
import DesignList from './features/designs/DesignList.jsx'

import OrderList from './features/orders/OrderList.jsx'
import OrderDetail from './features/orders/OrderDetail.jsx'
import ReturnList from './features/returns/ReturnList.jsx'
import ReturnCreate from './features/returns/ReturnCreate.jsx'
import ReturnDetail from './features/returns/ReturnDetail.jsx'
import CustomRequestList from './features/custom-requests/CustomRequestList.jsx'
import CustomRequestDetail from './features/custom-requests/CustomRequestDetail.jsx'

import ContentManager from './features/content/ContentManager.jsx'
import CouponList from './features/coupons/CouponList.jsx'
import Settings from './features/settings/Settings.jsx'
import Dashboard from './features/dashboard/Dashboard.jsx'

const productParent = { label: 'Products', path: '/products' }
const returnsParent = { label: 'Returns & Refunds', path: '/returns' }

export const router = createBrowserRouter([{
  element: <AdminLayout />,
  children: [
    { index: true, handle: { title: 'Dashboard' }, element: <Dashboard /> },
    { path: 'products', handle: { title: 'Products' }, element: <ProductList /> },
    { path: 'products/new', handle: { title: 'New product', parent: productParent }, element: <ProductForm /> },
    { path: 'products/:id', handle: { title: 'Edit product', parent: productParent }, element: <ProductForm /> },
    { path: 'inventory', handle: { title: 'Inventory' }, element: <InventoryTable /> },
    { path: 'categories', handle: { title: 'Categories' }, element: <CategoryManager /> },
    { path: 'collections', handle: { title: 'Collections' }, element: <CollectionManager /> },
    { path: 'designs', handle: { title: 'Designs' }, element: <DesignList /> },
    { path: 'orders', handle: { title: 'Orders' }, element: <OrderList /> },
    { path: 'orders/:id', handle: { title: 'Order details', parent: { label: 'Orders', path: '/orders' } }, element: <OrderDetail /> },
    { path: 'returns', handle: { title: 'Returns & Refunds' }, element: <ReturnList /> },
    { path: 'returns/new', handle: { title: 'New return', parent: returnsParent }, element: <ReturnCreate /> },
    { path: 'returns/:id', handle: { title: 'Return details', parent: returnsParent }, element: <ReturnDetail /> },
    { path: 'custom-requests', handle: { title: 'Custom requests' }, element: <CustomRequestList /> },
    { path: 'custom-requests/:id', handle: { title: 'Request details', parent: { label: 'Custom requests', path: '/custom-requests' } }, element: <CustomRequestDetail /> },
    { path: 'content', handle: { title: 'Storefront content' }, element: <ContentManager /> },
    { path: 'coupons', handle: { title: 'Coupons' }, element: <CouponList /> },
    { path: 'settings', handle: { title: 'Settings' }, element: <Settings /> },
    { path: '*', handle: { title: 'Page not found' }, element: <NotFound /> }
  ]
}])
