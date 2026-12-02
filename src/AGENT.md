ROLE
You are a senior React developer. Build the ADMIN PORTAL (CMS) for
"THE DRIPP STORE", a streetwear shop. Front end only, using mock data.

TECH
- React with JavaScript (JSX) and Vite. No Next.js, no TypeScript.
- React Router, Tailwind CSS, Zustand with localStorage persistence, Lucide icons
- No fetch or API calls. Seed from src/data/*.json on first run.
- All reads and writes go through src/services so APIs can replace them later.
- Include "Reset demo data" and "Export JSON" (same shapes as the seed files).

OUT OF SCOPE (do not build)
Login, roles, returns, refunds, customer management, shipping fees,
payment settings, tax or GST.

STYLE
Monochrome, matching the store: ink #141414, white, surface #F7F7F5,
border #D9D9D9. Square corners, no shadows. Barlow Condensed headings,
Arial body. Left sidebar (drawer on mobile), top bar with page title.
Dense, readable tables. Status badges use text, not color alone.

ROUTES
/                 Dashboard
/products         /products/new      /products/:id
/inventory
/categories       /collections
/orders           /orders/:id
/custom-requests  /custom-requests/:id
/content          Banners, top bar, menu, policy pages, FAQ
/coupons
/settings         Store details, low stock limit, export, reset

SHARED COMPONENTS (one file each)
1. AdminLayout, Sidebar, TopBar
2. DataTable: search, filters, sort, 10 per page, row selection, empty state
3. FormField, Select, Toggle, TagInput
4. ImageField: URL or file upload (JPG/PNG up to 2 MB), preview, fallback.
   Uploaded files are preview only; keep the file name, not the file.
5. Modal, ConfirmDialog (before every delete or cancel), Toast, StatusBadge

MODULES
6. Dashboard: StatCards (today's orders, today's sales excluding cancelled,
   orders to fulfil, open custom requests), LowStockList, RecentOrders.
   Calculate from data. "Today" is the device date.
7. ProductList: search by name or SKU; filter category, status, stock;
   bulk publish or unpublish.
8. ProductForm: name, slug (auto, unique), SKU (unique), description,
   category, color, price, MRP, tags, images, stock for S/M/L/XL,
   draft or published. Price must be above 0 and not above MRP.
9. InventoryTable: stock per size, inline adjust with a reason, low stock
   filter, AdjustmentHistory. Stock can never go below 0.
10. CategoryManager: add, edit, reorder, image. Block delete if it has products.
11. CollectionManager: add, edit, reorder, image, pick and order products.
12. OrderList: filter by status and date, search order ID or name.
13. OrderDetail: items, address, totals (read only), timeline, courier and
    tracking number, printable invoice and packing slip (no tax lines).
    Flow: PLACED > PACKED > SHIPPED > DELIVERED.
    Cancel only from PLACED or PACKED, with a reason; restore stock once.
    Courier and tracking are required before SHIPPED.
14. CustomRequestList and Detail: design preview and download, notes,
    quote amount, status NEW > QUOTED > APPROVED > PRINTING > COMPLETED,
    or REJECTED. A quote amount is required before QUOTED. No payments.
15. ContentManager: BannerForm, TopBarManager and MenuManager (API-backed,
    active toggle per row), PageEditor for policies, FaqEditor.
16. CouponList and CouponForm: unique code, percent or flat, minimum order,
    start and end date, usage limit, active toggle.
17. Settings: store name, email, phone, address, low stock limit.

FOLDERS
src/components (shared)   src/features/<module>   src/layouts
src/services   src/store   src/data   src/utils (money, date, slug, validate)

DESIGN DETAILS
- Sidebar 240px, ink background, white text; active item white with ink text
- Top bar 64px: page title, breadcrumb, primary action on the right
- Content padding 24px; cards white with 1px border
- Table rows 48px, sticky header, 40px thumbnails, row actions on the right
- Inputs 40px, label above, error text below; mark required fields
- Breakpoints: below 1024px the sidebar is a drawer; tables scroll sideways
- Money as Rs 1,499 (en-IN); dates as 01 Dec 2026, 10:30

DATA MODELS
Product {id, slug, sku, name, description, category, color, price, mrp,
  stock:{S,M,L,XL}, tags[], images[], imageUrl, status, createdAt, updatedAt}
Category {slug, name, imageUrl, order}
Collection {slug, name, description, imageUrl, productIds[], order}
Order {orderId, customer, address, city, placedAt, status, items[], subtotal,
  discount, shipping, total, courier, tracking, cancelReason, timeline[]}
CustomRequest {id, name, phone, size, color, qty, designUrl, notes[], quote,
  status, rejectReason, createdAt}
Banner {id, placement, eyebrow, title, text, link, imageUrl, active}
Coupon {code, type, percent, amount, minOrder, start, end, limit, active}
When seed data lacks a field, use an empty value. Set createdAt on first run.
Create each order timeline from its placedAt and current status.

SERVICES (return Promises, 300ms delay, throw readable errors)
list, get, create, update, remove for each model, plus:
adjustStock(productId, size, change, reason), updateOrderStatus(id, status, data),
cancelOrder(id, reason), reorder(type, ids), exportAll(), resetDemoData()

SCREEN DETAILS
Dashboard
- 4 stat cards, each linking to its filtered list
- Low stock table: product, size, units. Recent orders: the latest 5
- Show zero values and empty messages when there is nothing today

Products
- Columns: image, name, SKU, category, price, MRP, total stock, status, actions
- Actions: edit, duplicate (new id, slug, SKU, as draft), delete
- Block delete if the product is in an order; offer unpublish instead
- Deleting also removes it from collections
- Form sections: Basics, Pricing, Stock, Images, Organisation
- Name 3-80 characters; up to 6 images; first image is the main one
- Buttons: Save draft, Publish, Cancel

Inventory
- Columns: product, SKU, S, M, L, XL, total
- Adjust modal: size, add or remove, quantity (whole number), reason
  (Restock, Damaged, Correction, Other)
- History shows date, product, size, change, reason

Categories and collections
- Reorder with drag and drop and with up/down buttons
- Show product count; slug is unique and locked after creation
- Collection picker: search, select, selected list with reorder

Orders
- Columns: order ID, date, customer, items, total, status
- Detail shows only the next allowed action
- Every change adds a timeline entry; delivered and cancelled orders are final
- Totals come from the order and are never recalculated from current prices
- Print view hides the sidebar and buttons

Custom requests
- Columns: ID, name, size, color, quantity, quote, status
- Add internal notes with time; zoom and download the design
- Reject needs a reason; completed and rejected are final

Content
- Tabs: Banners, Top bar, Menu, Pages, FAQ, each with its own Save
- Banner live preview; one active banner per placement
- Page editor: title and plain text body with preview; no raw HTML
- FAQ: add, edit, delete, reorder

Coupons
- Columns: code, discount, minimum, dates, limit, status
- Status is Scheduled, Active, Expired or Off, worked out from dates and toggle
- Code is capitals and numbers; percent 1-90; flat amount above 0;
  end date not before start date

Settings
- Low stock limit is a whole number from 1 to 50
- Reset and export; reset asks for confirmation

STATES AND ACCESSIBILITY
Every screen: loading skeleton, empty state, error with retry, not-found page.
Save buttons disable while saving; show a toast after success or failure.
Keyboard support, visible focus, labelled inputs, focus trap in modals.

ACCEPTANCE CHECKS
- Publishing, editing and stock changes remain after a page refresh
- Duplicate SKU, slug or coupon code is rejected
- Price above MRP is rejected
- Stock cannot become negative
- An order cannot skip a status or ship without courier and tracking
- Cancelling ORD1005 adds back 1 of p12 size M and 1 of p8 size L, once only
- A category with products cannot be deleted
- Export downloads valid JSON; reset restores the seed data

MOCK DATA
Create one JSON file per heading. Expand compact rows into full objects.

products.json
Columns: id|slug|name|category|color|price|mrp|stock S,M,L,XL|tags
p1|classic-black-tee|Classic Black Tee|regular-fit|Black|499|799|5,12,0,4|bestseller
p2|oversized-white-tee|Oversized White Tee|oversized|White|699|999|3,8,10,2|new
p3|washed-grey-hoodie|Washed Grey Hoodie|hoodies|Grey|1299|1799|0,0,0,0|new
p4|striped-football-jersey|Striped Football Jersey|football-jerseys|Black|899|1199|6,9,7,3|bestseller
p5|wing-print-oversized-tee|Wing Print Oversized Tee|oversized|Black|899|1299|4,10,8,5|print,bestseller
p6|statue-graphic-tee|Statue Graphic Tee|oversized|Black|849|1199|2,6,6,0|print,new
p7|sand-oversized-tee|Sand Oversized Tee|oversized|Beige|749|1099|7,7,5,5|
p8|botanical-print-tee|Botanical Print Tee|regular-fit|Cream|599|899|5,8,4,2|print,new
p9|olive-essential-tee|Olive Essential Tee|regular-fit|Olive|449|699|9,11,9,6|
p10|sunburst-print-tee|Sunburst Print Tee|regular-fit|White|549|799|0,4,6,3|print
p11|black-pullover-hoodie|Black Pullover Hoodie|hoodies|Black|1399|1899|3,5,5,2|bestseller
p12|cream-print-hoodie|Cream Print Hoodie|hoodies|Cream|1499|1999|2,4,3,1|print,new
p13|brown-zip-hoodie|Brown Zip Hoodie|hoodies|Brown|1599|2199|4,4,4,4|
p14|number-08-jersey|Number 08 Jersey|football-jerseys|Black|999|1399|5,7,6,2|new
p15|white-retro-jersey|White Retro Jersey|football-jerseys|White|949|1299|3,6,0,3|
p16|red-street-jersey|Red Street Jersey|football-jerseys|Red|999|1499|4,8,8,4|bestseller
p17|tiger-graphic-tee|Tiger Graphic Tee|graphic-tees|Black|699|999|4,8,6,2|print,new
p18|skyline-graphic-tee|Skyline Graphic Tee|graphic-tees|White|649|899|5,5,5,5|print
p19|flame-graphic-tee|Flame Graphic Tee|graphic-tees|Grey|749|1099|2,7,7,3|print,bestseller
p20|black-classic-polo|Black Classic Polo|polos|Black|799|1199|6,9,8,4|bestseller
p21|white-tipped-polo|White Tipped Polo|polos|White|849|1199|3,6,4,0|new
p22|navy-knit-polo|Navy Knit Polo|polos|Navy|999|1399|2,4,4,2|
p23|grey-crew-sweatshirt|Grey Crew Sweatshirt|sweatshirts|Grey|1099|1599|4,6,6,3|bestseller
p24|black-print-sweatshirt|Black Print Sweatshirt|sweatshirts|Black|1199|1699|3,5,5,1|print,new
p25|cream-sweatshirt|Cream Sweatshirt|sweatshirts|Cream|1049|1499|0,3,5,2|
p26|black-long-sleeve|Black Long Sleeve Tee|long-sleeves|Black|699|999|7,9,7,5|
p27|olive-long-sleeve|Olive Long Sleeve Tee|long-sleeves|Olive|729|1049|4,6,6,2|new
p28|sleeve-print-tee|Sleeve Print Tee|long-sleeves|White|799|1099|3,5,4,2|print
p29|white-rib-tank|White Rib Tank|tank-tops|White|349|499|8,10,8,6|
p30|black-gym-tank|Black Gym Tank|tank-tops|Black|399|599|5,8,8,4|bestseller
p31|washed-print-tank|Washed Print Tank|tank-tops|Grey|449|649|0,0,0,0|print
p32|black-joggers|Black Joggers|joggers|Black|999|1499|5,9,9,5|bestseller
p33|grey-joggers|Grey Joggers|joggers|Grey|949|1399|3,7,6,3|
p34|cargo-joggers|Cargo Joggers|joggers|Olive|1199|1699|2,5,5,2|new
p35|graffiti-graphic-tee|Graffiti Graphic Tee|graphic-tees|Black|799|1199|3,6,6,3|print,new
p36|beige-pocket-polo|Beige Pocket Polo|polos|Beige|899|1299|4,5,5,2|
For each: sku = "DS-" + id in capitals; status "published" except p31 "draft";
description "Sample description";
imageUrl = https://placehold.co/800x1000/png?text=<name, URL encoded>

categories.json (slug: name, in this order)
oversized: Oversized T-Shirts; regular-fit: Regular Fit T-Shirts; hoodies: Hoodies;
football-jerseys: Football Jerseys; graphic-tees: Graphic Tees; polos: Polo T-Shirts;
sweatshirts: Sweatshirts; long-sleeves: Long Sleeves; tank-tops: Tank Tops;
joggers: Joggers

collections.json (slug: name: product ids)
print-edit: The Print Edit: p5,p6,p8,p10,p12
monochrome: Monochrome: p1,p2,p11,p15
earth-tones: Earth Tones: p7,p9,p13,p27
match-day: Match Day: p4,p14,p15,p16
winter-layers: Winter Layers: p3,p11,p23,p24
oversized-club: Oversized Club: p2,p5,p6,p7
smart-casual: Smart Casual: p20,p21,p22,p36
gym-ready: Gym Ready: p29,p30,p32,p33
everyday-basics: Everyday Basics: p1,p9,p26,p29
street-art: Street Art: p17,p18,p19,p35
Category and collection images: https://placehold.co/600x600/png?text=<name>

orders.json  (items are productId/size/qty/unit price)
[
 {"orderId":"ORD1001","customer":"Test User A","city":"Bengaluru","placedAt":"2026-11-28T10:30:00+05:30","status":"SHIPPED","courier":"Demo Courier","tracking":"TRK1001","items":["p1/M/2/499","p2/L/1/699"],"subtotal":1697,"discount":170,"shipping":0,"total":1527},
 {"orderId":"ORD1002","customer":"Test User B","city":"Chennai","placedAt":"2026-11-18T14:10:00+05:30","status":"DELIVERED","courier":"Demo Courier","tracking":"TRK1002","items":["p5/L/1/899","p9/M/1/449"],"subtotal":1348,"discount":0,"shipping":0,"total":1348},
 {"orderId":"ORD1003","customer":"Test User C","city":"Mumbai","placedAt":"2026-11-30T09:15:00+05:30","status":"PLACED","items":["p9/S/1/449"],"subtotal":449,"discount":0,"shipping":79,"total":528},
 {"orderId":"ORD1004","customer":"Test User D","city":"Pune","placedAt":"2026-11-12T19:40:00+05:30","status":"CANCELLED","cancelReason":"Sample reason","items":["p14/M/2/999"],"subtotal":1998,"discount":200,"shipping":0,"total":1798},
 {"orderId":"ORD1005","customer":"Test User E","city":"Hyderabad","placedAt":"2026-11-29T11:05:00+05:30","status":"PACKED","items":["p12/M/1/1499","p8/L/1/599"],"subtotal":2098,"discount":0,"shipping":0,"total":2098}
]
Use "Sample address" for every street address.

custom-requests.json
[
 {"id":"CR1","name":"Test User A","phone":"9000000001","size":"M","color":"Black","qty":1,"status":"NEW","quote":null},
 {"id":"CR2","name":"Test User B","phone":"9000000002","size":"L","color":"White","qty":10,"status":"QUOTED","quote":5500},
 {"id":"CR3","name":"Test User C","phone":"9000000003","size":"S","color":"Cream","qty":2,"status":"APPROVED","quote":1500},
 {"id":"CR4","name":"Test User D","phone":"9000000004","size":"XL","color":"Black","qty":25,"status":"PRINTING","quote":12500},
 {"id":"CR5","name":"Test User E","phone":"9000000005","size":"M","color":"Grey","qty":3,"status":"COMPLETED","quote":2100}
]
Design image: https://placehold.co/600x600/png?text=Design+<id>

banners.json
[
 {"id":"b1","placement":"hero","title":"WEAR YOUR VIBE.","link":"/shop","active":true,"imageUrl":"https://placehold.co/1600x540/png?text=Hero"},
 {"id":"b2","placement":"featured","title":"THE PRINT EDIT.","link":"/collections/print-edit","active":true,"imageUrl":"https://placehold.co/800x350/png?text=Print+Edit"}
]

coupons.json
[
 {"code":"WELCOME10","type":"percent","percent":10,"minOrder":0,"start":"2026-11-01","end":"2026-12-31","limit":500,"active":true},
 {"code":"FLAT100","type":"flat","amount":100,"minOrder":999,"start":"2026-12-01","end":"2026-12-15","limit":100,"active":true},
 {"code":"OLD20","type":"percent","percent":20,"minOrder":1499,"start":"2026-10-01","end":"2026-10-31","limit":50,"active":false}
]

content.json
topBar: "Premium Streetwear. Made for Your Style."
menu: Home, Shop All, Oversized, Regular Fit, Hoodies, Football Jerseys, Custom T-shirts
pages: about, faq, shipping, returns, privacy, terms (sample title and body;
these are text pages only)
faq: three sample question and answer pairs

inventory-log.json
[{"productId":"p3","size":"M","change":-4,"reason":"Sold out","at":"2026-11-27T18:00:00+05:30"}]

settings.json
{"storeName":"The Dripp Store","email":"support@example.com","phone":"9000000000","address":"Sample address","lowStockLimit":3}

RULES
- Low stock means a size has stock from 1 to the limit; 0 is out of stock.
- Money is in INR. Validate forms and show errors beside fields.
- Warn before leaving a form with unsaved changes.

BUILD ORDER
1. Setup, seed data, services, layout, shared components
2. Products, inventory, categories, collections
3. Orders and custom requests
4. Content, coupons, settings, dashboard
After each step, run the app, fix errors, and tell me what to test.