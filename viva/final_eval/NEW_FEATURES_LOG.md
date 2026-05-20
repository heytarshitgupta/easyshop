# 🆕 EasyShop — NEW FEATURES LOG (Eval-3 Additions)

> Yeh document sirf **nayi features** cover karta hai jo existing inventory management project mein add ki gayi hain.
> Language: Hinglish (Hindi + English mix) for viva preparation.

---

## 📁 Files Changed / Created Summary

### Modified Files (Existing)
| File | Kya Change Kiya |
|---|---|
| `src/app.js` | Root redirect fix + 3 route imports + 3 `app.use()` mounts + Socket.io events |
| `src/config/prismaClient.js` | Prisma v7 ke liye `@prisma/adapter-pg` se PostgreSQL connection banaya |
| `src/routes/customerAuth.js` | 5 naye dashboard routes add kiye (dashboard, orders, profile, update, change-password) |
| `src/controllers/customerAuthController.js` | Login/Register redirects `/` se `/customer/dashboard` pe bheje |
| `src/views/customer/login.ejs` | Dark theme se redesign |
| `src/views/customer/register.ejs` | Dark theme se redesign |
| `src/views/orders/index.ejs` | Dark theme redesign + real-time toast + notification sound |
| `package.json` | `prisma`, `@prisma/client`, `pg`, `@prisma/adapter-pg` dependencies add hui |

### New Files Created (27 files)

| File | Purpose |
|---|---|
| `prisma/schema.prisma` | SalesLog model for PostgreSQL |
| `prisma.config.ts` | Prisma v7 config — DATABASE_URL yahan se read hoti hai |
| `prisma/migrations/.../migration.sql` | Auto-generated SQL — SalesLog table create karta hai |
| `src/config/prismaClient.js` | Singleton PrismaClient instance with pg adapter |
| `src/services/analyticsService.js` | `logSale()` + `getSalesAnalytics()` functions |
| `src/models/Customer.js` | Customer Mongoose schema |
| `src/models/Order.js` | Order Mongoose schema |
| `src/models/Cart.js` | Cart Mongoose schema |
| `src/controllers/customerAuthController.js` | Customer register/login/logout logic |
| `src/controllers/shopController.js` | Storefront, cart, order placement, tracking |
| `src/controllers/ordersController.js` | Shopkeeper order management |
| `src/routes/customerAuth.js` | Customer auth routes |
| `src/routes/shop.js` | Public storefront + cart + order routes |
| `src/routes/orders.js` | Shopkeeper order management routes |
| `src/middlewares/customerAuth.js` | `isCustomerLoggedIn` middleware |
| `src/views/customer/register.ejs` | Customer registration form |
| `src/views/customer/login.ejs` | Customer login form |
| `src/views/shop/storefront.ejs` | Product grid with add-to-cart |
| `src/views/shop/product.ejs` | Single product detail page |
| `src/views/shop/cart.ejs` | Cart view + place order button |
| `src/views/shop/orderTracking.ejs` | Live order tracking with Socket.io |
| `src/views/shop/orders.ejs` | Customer order history |
| `src/views/orders/index.ejs` | Shopkeeper orders dashboard |

---

## 1️⃣ PostgreSQL + Prisma Setup

### Kyun PostgreSQL add kiya MongoDB ke saath?

Humara project pehle se **MongoDB** use karta hai products aur users ke liye. Ab humne **PostgreSQL** add kiya specifically **sales analytics** ke liye.

**Reason:** PostgreSQL relational database hai — isme **aggregation queries** (SUM, COUNT, GROUP BY) bahut fast aur reliable hoti hain. Sales data structured hai (fixed columns), toh relational DB better fit hai. MongoDB flexible hai documents ke liye, PostgreSQL strong hai analytics ke liye.

**Ek project mein dono databases** — isko **Polyglot Persistence** kehte hain. Har kaam ke liye best tool use karo.

### SalesLog Table (PostgreSQL)

```prisma
model SalesLog {
  id          Int      @id @default(autoincrement())  // Primary key, auto-increment
  shopId      String                                   // Kaunsi shop ka sale hai (MongoDB User _id as string)
  shopName    String                                   // Shop owner ka username
  productName String                                   // Kaunsa product bika
  quantity    Int                                       // Kitne units bike
  amount      Float                                    // Total paisa (price × quantity)
  orderId     String                                   // MongoDB Order _id as string
  createdAt   DateTime @default(now())                 // Kab bika — auto timestamp
}
```

**Generated SQL:**
```sql
CREATE TABLE "SalesLog" (
    "id" SERIAL NOT NULL,
    "shopId" TEXT NOT NULL,
    "shopName" TEXT NOT NULL,
    "productName" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "amount" DOUBLE PRECISION NOT NULL,
    "orderId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "SalesLog_pkey" PRIMARY KEY ("id")
);
```

### prismaClient.js — Singleton Instance

```js
const { PrismaClient } = require('@prisma/client');
const { Pool } = require('pg');
const { PrismaPg } = require('@prisma/adapter-pg');

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

module.exports = prisma;
```

**Kyun Singleton?** Nodemon har save pe server restart karta hai. Agar har baar naya PrismaClient banayenge toh connection pool exhaust ho jayega. Singleton ek hi instance reuse karta hai.

**Kyun Adapter?** Prisma v7 mein `url` schema.prisma se hata diya gaya. Ab `prisma.config.ts` mein URL jaati hai, aur client ko `@prisma/adapter-pg` dena padta hai direct DB connection ke liye.

### analyticsService.js — Functions

**`logSale({ shopId, shopName, productName, quantity, amount, orderId })`**
- Kya karta hai: Ek sale record **PostgreSQL** mein insert karta hai
- Kab call hota hai: Jab customer order place karta hai, har item ke liye ek baar
- Code: `prisma.salesLog.create({ data: { ... } })`

**`getSalesAnalytics(shopId)`**
- Kya return karta hai: `{ totalRevenue, totalOrders, bestSellingProduct }`
- **Total Revenue**: `prisma.salesLog.aggregate({ _sum: { amount: true } })` — saare amounts ka sum
- **Total Orders**: `prisma.salesLog.aggregate({ _count: { id: true } })` — kitne sale records
- **Best Selling Product**: `prisma.salesLog.groupBy({ by: ['productName'], _sum: { quantity: true }, orderBy: desc, take: 1 })` — sabse zyada bika hua product

### MongoDB vs PostgreSQL — Is Project Mein

| Aspect | MongoDB (Mongoose) | PostgreSQL (Prisma) |
|---|---|---|
| **Data Type** | Documents (flexible JSON) | Tables (fixed columns) |
| **Used For** | Users, Products, Orders, Cart, Customers | Sales Analytics (SalesLog) |
| **Why** | Schema change hota rehta hai, nested arrays (order items) | Aggregation fast hai (SUM, COUNT, GROUP BY) |
| **ODM/ORM** | Mongoose | Prisma |
| **Connection** | `mongoose.connect(MONGO_URI)` | `PrismaClient({ adapter })` with pg Pool |

---

## 2️⃣ Customer Order System

### Naye Mongoose Models

**Customer.js** — Jo log shop se khareedna chahte hain
```
name:      String (required) — Customer ka naam
email:     String (required, unique, lowercase) — Login ke liye
password:  String (required) — bcrypt se hashed
phone:     String (optional)
timestamps: true — createdAt, updatedAt auto
```

**Order.js** — Placed order ka record
```
customerId:    ObjectId → Customer (kisne order kiya)
shopId:        ObjectId → User (kis shop se)
items:         Array of { productId, productName, quantity, price }
totalAmount:   Number (saare items ka total)
status:        Enum ['pending','confirmed','ready','delivered','cancelled']
paymentMethod: Enum ['cod','online'] (abhi sirf COD)
timestamps:    true
```

**Cart.js** — Customer ka temporary cart (order se pehle)
```
customerId: ObjectId → Customer
shopId:     ObjectId → User (kis shop ka cart)
items:      Array of { productId, productName, price, quantity, image }
timestamps: true
```

### Customer Auth — Shopkeeper Auth Se Alag Kyun?

| | Shopkeeper Auth | Customer Auth |
|---|---|---|
| **Session Key** | `req.session.user` | `req.session.customerId` |
| **Middleware** | `isAuthenticated` | `isCustomerLoggedIn` |
| **Login With** | Username + Password | Email + Password |
| **Routes** | `/login`, `/register` | `/customer/login`, `/customer/register` |
| **Purpose** | Inventory manage karna | Shop se khareedna |

Dono alag isliye hain kyunki **ek hi session mein dono roles conflict karenge**. Shopkeeper apna dashboard dekhta hai, customer storefront dekhta hai.

### Public Storefront — `/shop/:username`

```
GET /shop/:username
```
- **Public route** — koi bhi access kar sakta hai, login zaruri nahi
- URL mein shopkeeper ka username daalte ho (e.g., `/shop/tarshit`)
- Server `User.findOne({ username })` se shop dhundhta hai
- Uske products dikhata hai (`Product.find({ userId: shop._id, stock: { $gt: 0 } })`)
- Sirf in-stock products dikhte hain

### Cart System

| Route | Method | Kya karta hai | Login Required? |
|---|---|---|---|
| `/shop/:username/cart/add` | POST | Product cart mein daalo | ✅ Customer |
| `/shop/:username/cart` | GET | Cart dekho | ✅ Customer |
| `/shop/:username/cart/remove/:productId` | POST | Item hatao | ✅ Customer |

- Cart **per-customer per-shop** hota hai — agar tum 2 alag shops se khareedna chahte ho toh 2 alag carts banenge
- Agar same product dubara add karo toh quantity badh jaati hai (merge)

### Order Placement — Full Flow

```
Customer clicks "Place Order (COD)"
  → POST /shop/:username/order/place
  → shopController.placeOrder() runs:
     1. Shop find karo (User.findOne)
     2. Customer find karo (Customer.findById)
     3. Cart find karo, check if not empty
     4. Har item ka stock verify karo
     5. Order create karo (Order model mein save)
     6. Har item ke liye:
        - Product.stock -= quantity (stock kam karo)
        - Product.sold += quantity (sold badhao)
        - logSale() call karo → PostgreSQL mein write
     7. Cart delete karo (Cart.findOneAndDelete)
     8. Socket.io emit: 'newOrder' → shopkeeper ko alert
     9. Nodemailer: customer ko confirmation email
    10. Nodemailer: shopkeeper ko new order alert email
    11. Redirect to order tracking page
```

### Live Order Tracking

Customer ke order tracking page pe **Socket.io** se real-time status update hota hai:

```
Customer opens /shop/:username/order/:orderId
  → Client JS: socket.emit('joinOrderRoom', orderId)
  → Server: socket.join(`order:${orderId}`)
  → Jab shopkeeper status update kare:
     → Server: io.to(`order:${orderId}`).emit('orderStatusUpdated', { status })
     → Client JS: socket.on('orderStatusUpdated', data => update DOM)
  → Progress bar update hota hai WITHOUT page refresh
```

**Progress Bar Mapping:**
| Status | Width | Color |
|---|---|---|
| pending | 10% | Green |
| confirmed | 40% | Green |
| ready | 70% | Green |
| delivered | 100% | Green |
| cancelled | 100% | Red |

---

## 3️⃣ Socket.io — New Events

### Naye Events Jo Add Kiye

| Event | Kaun Emit Karta Hai | Kaun Sunta Hai | Kya Data Jaata Hai | Kya Hota Hai |
|---|---|---|---|---|
| `joinOrderRoom` | Customer (client) | Server | `orderId` | Customer us order ke room mein join hota hai |
| `joinShopRoom` | Shopkeeper (client) | Server | `shopId` | Shopkeeper apni shop ke room mein join hota hai |
| `newOrder` | Server (controller) | Shopkeeper (client) | `{ orderId, customerName, totalAmount }` | Shopkeeper ko alert dikhta hai — "Naya order aaya!" |
| `orderStatusUpdated` | Server (controller) | Customer (client) | `{ status }` | Customer ka tracking page real-time update hota hai |

### Pehle se existing event (unchanged):
| Event | Purpose |
|---|---|
| `stock-updated` | Jab shopkeeper sell kare toh sabhi connected dashboards update ho |

### Room System:
- `order:${orderId}` — Ek specific order track karne ke liye
- `shop:${shopId}` — Ek specific shop ke shopkeeper ko notifications bhejne ke liye

---

## 4️⃣ Email Notifications (Nodemailer)

### 3 Nayi Emails Add Hui

**1. Customer ko Order Confirmation**
```
Kab: Order place hone ke baad
To: customer.email
Subject: "EasyShop - Order Confirmation from {shopName}"
Body: Order ID, Total Amount, Thank you message
```

**2. Shopkeeper ko New Order Alert**
```
Kab: Customer order place kare
To: shop.email (shopkeeper ka registered email)
Subject: "EasyShop - New Order Received"
Body: Customer name, Order ID, Total Amount
```

**3. Customer ko Status Change**
```
Kab: Shopkeeper order status update kare
To: customer.email
Subject: "EasyShop - Order {STATUS}"
Body: Customer name, new status, total amount
```

Saari emails **Nodemailer + Gmail App Password** se jaati hain (same setup jo pehle se tha OTP ke liye).

---

## 5️⃣ Shopkeeper Order Management

### Routes
| Method | Endpoint | Kya karta hai |
|---|---|---|
| GET | `/orders` | Saare orders dikhao (shopkeeper ke) |
| POST | `/orders/:orderId/status` | Order status update karo |

- **Protected** by `isAuthenticated` middleware (sirf logged-in shopkeeper)
- Orders table mein: Order ID, Customer Name, Date, Amount, Status, Action (dropdown + Update button)
- Socket.io se **real-time alert** jab naya order aaye
- Status update karne pe customer ko **email + Socket.io event** dono jaate hain

---

## 6️⃣ New API Routes — Complete Map

### Customer Auth Routes (`/customer/...`)
| Method | Endpoint | Handler | Auth? |
|---|---|---|---|
| GET | `/customer/register` | `getRegister` | ❌ |
| POST | `/customer/register` | `postRegister` | ❌ |
| GET | `/customer/login` | `getLogin` | ❌ |
| POST | `/customer/login` | `postLogin` | ❌ |
| GET | `/customer/logout` | `logout` | ❌ |

### Shop Routes (`/shop/...`)
| Method | Endpoint | Handler | Auth? |
|---|---|---|---|
| GET | `/shop/:username` | `getStorefront` | ❌ Public |
| GET | `/shop/:username/product/:productId` | `getProductDetail` | ❌ Public |
| POST | `/shop/:username/cart/add` | `addToCart` | ✅ Customer |
| GET | `/shop/:username/cart` | `getCart` | ✅ Customer |
| POST | `/shop/:username/cart/remove/:productId` | `removeFromCart` | ✅ Customer |
| POST | `/shop/:username/order/place` | `placeOrder` | ✅ Customer |
| GET | `/shop/:username/orders` | `getCustomerOrders` | ✅ Customer |
| GET | `/shop/:username/order/:orderId` | `getOrderTracking` | ✅ Customer |

### Shopkeeper Order Routes (`/orders/...`)
| Method | Endpoint | Handler | Auth? |
|---|---|---|---|
| GET | `/orders` | `getShopOrders` | ✅ Shopkeeper |
| POST | `/orders/:orderId/status` | `updateOrderStatus` | ✅ Shopkeeper |

---

## 7️⃣ Viva Questions & Answers — Sirf New Features

### Q1: PostgreSQL kyun add kiya jab MongoDB pehle se tha?
**A:** Yeh **Polyglot Persistence** hai — har database apne kaam ke liye best hai. MongoDB flexible hai products/orders ke liye (nested arrays, changing schema). PostgreSQL relational hai — sales analytics mein SUM, COUNT, GROUP BY queries bahut fast chalti hain. Dono saath mein use karne se best of both worlds milta hai.

### Q2: Prisma kya hai aur Mongoose se kaise different hai?
**A:** Dono ORMs hain (Object-Relational/Document Mapping). Mongoose MongoDB ke liye hai (ODM), Prisma PostgreSQL ke liye hai (ORM). Mongoose mein schema JS mein likhte hain, Prisma mein `.prisma` file mein likhte hain. Prisma auto-generates TypeScript types aur migration SQL files bhi banata hai.

### Q3: prismaClient.js mein singleton pattern kyun use kiya?
**A:** Nodemon har code change pe server restart karta hai. Agar har restart pe naya PrismaClient banayenge toh PostgreSQL ka connection pool exhaust ho jayega (too many connections error). Singleton ek hi instance reuse karta hai.

### Q4: `@prisma/adapter-pg` kyun chahiye? Direct connection kyun nahi?
**A:** Prisma v7 mein architecture change hua hai. Ab `schema.prisma` mein `url` nahi likhte. Connection URL `prisma.config.ts` mein jaati hai migrations ke liye, aur runtime pe client ko ek **adapter** dena padta hai. `@prisma/adapter-pg` Node.js `pg` pool ko Prisma ke saath connect karta hai.

### Q5: logSale() function kab aur kahan call hota hai?
**A:** `shopController.js → placeOrder()` mein, jab customer order place karta hai. Har item ke liye ek baar call hota hai. For example: agar order mein 3 items hain toh logSale() 3 baar call hoga — 3 rows PostgreSQL mein insert hongi.

### Q6: getSalesAnalytics() kaise kaam karta hai?
**A:** Yeh 2 Prisma queries run karta hai:
1. `aggregate()` — Total revenue (`_sum: amount`) aur total orders (`_count: id`)
2. `groupBy(['productName'])` — Products ko group karo, quantity ka sum lo, descending sort karo, top 1 lo = best selling product

### Q7: Customer auth shopkeeper auth se alag kyun hai?
**A:** Dono ka role alag hai. Shopkeeper inventory manage karta hai (`req.session.user`), customer shopping karta hai (`req.session.customerId`). Agar same session key use karein toh conflict hoga — ek logout kare toh dusra bhi logout ho jayega. Alag session keys se dono independently kaam karte hain.

### Q8: `/shop/:username` route mein `:username` kya hai?
**A:** Yeh Express ka **route parameter** hai. URL mein jo bhi value aaye (e.g., `/shop/tarshit`), woh `req.params.username` mein mil jaati hai. Server us username se User model mein search karta hai aur uske products dikhata hai. Yeh **public route** hai — customer login zaruri nahi.

### Q9: Cart per-customer per-shop kyun hai?
**A:** Agar ek customer 2 alag shops se khareedna chahe toh uske 2 alag carts honge. `Cart.findOne({ customerId, shopId })` — yeh combination unique cart identify karta hai. Isse ek shop ka cart dusri shop ke saath mix nahi hota.

### Q10: Order place karte waqt stock kaise deduct hota hai?
**A:** `placeOrder()` mein loop chalta hai har cart item pe:
```js
product.stock -= item.quantity;
product.sold += item.quantity;
await product.save();
```
Pehle stock verify hota hai (`product.stock < item.quantity` check), phir deduct hota hai. Agar stock insufficient ho toh error return hota hai, order nahi banta.

### Q11: Socket.io mein room system kaise kaam karta hai?
**A:** Room ek virtual group hai. `socket.join('order:abc123')` — yeh client ko us room mein daal deta hai. `io.to('order:abc123').emit('event', data)` — yeh sirf us room ke members ko message bhejta hai, baaki sabko nahi. Isse targeted real-time updates hote hain bina broadcast ke.

### Q12: `joinOrderRoom` aur `joinShopRoom` events kya karte hain?
**A:** Jab customer order tracking page khole, client emit karta hai `joinOrderRoom(orderId)` — server usko `order:${orderId}` room mein daalta hai. Jab shopkeeper orders dashboard khole, client emit karta hai `joinShopRoom(shopId)` — server usko `shop:${shopId}` room mein daalta hai. Ab targeted events bhej sakte hain.

### Q13: Order status update ka full flow batao?
**A:** Shopkeeper dropdown se status select karke "Update" click karta hai → `POST /orders/:orderId/status` → Server `Order.findOneAndUpdate()` karta hai → `io.to('order:${orderId}').emit('orderStatusUpdated', { status })` → Customer ke tracking page pe progress bar real-time update hota hai → Customer ko email bhi jaati hai status change ki.

### Q14: Nodemailer se email kab kab jaati hai nayi features mein?
**A:** Teen jagah:
1. Customer order place kare → customer ko confirmation
2. Customer order place kare → shopkeeper ko alert
3. Shopkeeper status update kare → customer ko notification
Teeno `transporter.sendMail()` use karte hain with Gmail App Password.

### Q15: `isCustomerLoggedIn` middleware kaise kaam karta hai?
**A:** Simple check: `if (req.session.customerId) return next()` — agar session mein customerId hai toh aage jaao. Nahi hai toh `req.session.returnTo = req.originalUrl` save karo (taaki login ke baad wapas aaye) aur `/customer/login` pe redirect karo. Shopkeeper ke `isAuthenticated` jaisa hi hai, bas `req.session.user` ki jagah `req.session.customerId` check karta hai.

---

## 8️⃣ Architecture Diagram — After New Features

```
                    ┌──────────────────────────────┐
                    │         BROWSER              │
                    │  (Shopkeeper / Customer)      │
                    └──────────┬───────────────────┘
                               │ HTTP + WebSocket
                    ┌──────────▼───────────────────┐
                    │       server.js               │
                    │       src/app.js              │
                    │  Express + Socket.io          │
                    └──────────┬───────────────────┘
                               │
              ┌────────────────┼────────────────┐
              │                │                │
     ┌────────▼──────┐ ┌──────▼──────┐ ┌───────▼──────┐
     │ authRoutes    │ │ shopRoutes  │ │ orderRoutes  │
     │ productRoutes │ │ customerAuth│ │              │
     └────────┬──────┘ └──────┬──────┘ └───────┬──────┘
              │                │                │
     ┌────────▼──────────────────────────────────▼──────┐
     │              CONTROLLERS                         │
     │  authController, productController,              │
     │  shopController, customerAuthController,         │
     │  ordersController                                │
     └────────┬────────────────────────────┬────────────┘
              │                            │
     ┌────────▼────────┐          ┌────────▼────────┐
     │   MONGODB       │          │   POSTGRESQL    │
     │   (Mongoose)    │          │   (Prisma)      │
     │                 │          │                 │
     │ Users           │          │ SalesLog        │
     │ Products        │          │                 │
     │ Customers       │          └─────────────────┘
     │ Orders          │
     │ Carts           │
     └─────────────────┘
```

---

## 9️⃣ Customer Dashboard UI System

### Kya Banaya?

Customer ke liye ek **complete separate dashboard** banaya — shopkeeper dashboard se bilkul alag. Customer apna data dekh sakta hai, orders filter kar sakta hai, aur profile edit kar sakta hai.

### Nayi Files (8 files)

| File | Purpose |
|---|---|
| `src/controllers/customerDashController.js` | Dashboard, orders, profile, password change ka logic |
| `src/views/layouts/customerStyles.ejs` | Shared CSS — dark theme, sabhi customer views mein include hoti hai |
| `src/views/layouts/customerNav.ejs` | Shared navbar — Dashboard, My Orders, Profile, Logout |
| `src/views/customer/dashboard.ejs` | Stats cards + ordered shops list |
| `src/views/customer/orders.ejs` | Orders list with filter + Socket.io real-time updates |
| `src/views/customer/profile.ejs` | Account details + password change form |
| `src/views/customer/login.ejs` | Redesigned — dark theme, Inter font, blur card |
| `src/views/customer/register.ejs` | Redesigned — dark theme, consistent look |

### Modified Files (5 files)

| File | Kya Change Kiya |
|---|---|
| `src/routes/customerAuth.js` | 5 naye routes: `/dashboard`, `/orders`, `/profile`, `/profile/update`, `/profile/change-password` |
| `src/controllers/customerAuthController.js` | Register/Login redirect ab `/customer/dashboard` pe jaata hai |
| `src/views/orders/index.ejs` | Dark theme, toast notification, Web Audio API sound on new order |
| `src/views/customer/login.ejs` | Dark glassmorphism design |
| `src/views/customer/register.ejs` | Dark glassmorphism design |

### Customer Dashboard Features

**`/customer/dashboard`** (Protected)
- Welcome message with customer name
- 4 stat cards: Total Orders, Pending/Active, Delivered, Total Spent
- Unique shops list — har shop se: last order date, total orders, "View Shop" + "My Orders" buttons

**`/customer/orders`** (Protected)
- Saare orders across all shops
- Filter pills: All / Pending / Confirmed / Ready / Delivered / Cancelled
- Real-time status badge update via Socket.io WITHOUT page refresh
- Har order card mein: Order ID, shop name, items chips, total, status badge, "Track Order" button

**`/customer/profile`** (Protected)
- Account details edit (name, phone) — email disabled
- Password change: current password verify → hash new password
- Stats: orders placed, total spent, member since date

**Shopkeeper `/orders` dashboard improvements:**
- Dark theme match kiya existing dashboard se
- Real-time toast notification jab naya order aaye
- Notification sound — Web Audio API se (beep sound, no file needed)
- 4 second baad auto-reload to show new order

---

## 🔧 Bug Fixes

### Root Redirect Fix (`src/app.js`)

**Problem:** `localhost:3000` pe jaate toh hamesha `/login` (shopkeeper) pe redirect hota tha, even if customer logged in tha. Aur customer login/register pages `/dashboard` (shopkeeper dashboard) pe redirect kar rahe the.

**Root Cause:**
```js
// PEHLE (buggy):
app.get('/', (req, res) => {
    res.redirect(req.session.user ? '/dashboard' : '/login');
    // ❌ req.session.customerId check hi nahi tha!
});
```

**Fix:**
```js
// BAAD MEIN (fixed):
app.get('/', (req, res) => {
    if (req.session.user) return res.redirect('/dashboard');           // Shopkeeper
    if (req.session.customerId) return res.redirect('/customer/dashboard'); // Customer
    res.redirect('/login');                                             // No one logged in
});
```

**Customer Auth redirects fix (`customerAuthController.js`):**
```js
// PEHLE: res.redirect('/');  ← root se phir /login pe jaata
// BAAD:  res.redirect('/customer/dashboard');  ← directly customer dashboard
```

---

## 🗺️ Complete Route Map (After All Features)

### Customer Routes
| Method | Endpoint | Auth? | Kya Karta Hai |
|---|---|---|---|
| GET | `/customer/register` | ❌ | Registration form |
| POST | `/customer/register` | ❌ | Register → `/customer/dashboard` |
| GET | `/customer/login` | ❌ | Login form |
| POST | `/customer/login` | ❌ | Login → `/customer/dashboard` |
| GET | `/customer/logout` | ❌ | Logout → `/customer/login` |
| GET | `/customer/dashboard` | ✅ Customer | Dashboard with stats & shops |
| GET | `/customer/orders` | ✅ Customer | All orders with filter |
| GET | `/customer/profile` | ✅ Customer | Profile page |
| POST | `/customer/profile/update` | ✅ Customer | Update name/phone |
| POST | `/customer/profile/change-password` | ✅ Customer | Change password |

### Shop (Public Storefront) Routes
| Method | Endpoint | Auth? | Kya Karta Hai |
|---|---|---|---|
| GET | `/shop/:username` | ❌ Public | Product grid storefront |
| GET | `/shop/:username/product/:id` | ❌ Public | Product detail |
| POST | `/shop/:username/cart/add` | ✅ Customer | Add to cart |
| GET | `/shop/:username/cart` | ✅ Customer | View cart |
| POST | `/shop/:username/cart/remove/:id` | ✅ Customer | Remove from cart |
| POST | `/shop/:username/order/place` | ✅ Customer | Place order |
| GET | `/shop/:username/orders` | ✅ Customer | Per-shop order history |
| GET | `/shop/:username/order/:id` | ✅ Customer | Order tracking (Socket.io) |

### Shopkeeper Routes
| Method | Endpoint | Auth? | Kya Karta Hai |
|---|---|---|---|
| GET | `/orders` | ✅ Shopkeeper | All incoming orders |
| POST | `/orders/:id/status` | ✅ Shopkeeper | Update order status |

---

## 🎤 Additional Viva Questions (Customer Dashboard)

### Q16: Customer Dashboard aur Shopkeeper Dashboard alag kyun rakhe?
**A:** Dono ke roles completely different hain. Shopkeeper inventory manage karta hai (`req.session.user`), customer shopping karta hai (`req.session.customerId`). Ek shared dashboard confusing hoga. Alag dashboards se:
- Alag session keys → no conflict
- Alag middlewares (`isAuthenticated` vs `isCustomerLoggedIn`)
- Alag views/routes → clean separation of concerns

### Q17: Root URL `localhost:3000` pe kya hota hai? Bug kya tha?
**A:** Bug yeh tha ki root redirect sirf `req.session.user` check karta tha (shopkeeper). Agar customer logged in hota toh bhi `/login` pe jaata. Fix: ab teen cases hain — shopkeeper logged in → `/dashboard`, customer logged in → `/customer/dashboard`, koi nahi → `/login`.

### Q18: Customer Orders page pe real-time update kaise kaam karta hai bina page refresh ke?
**A:** Jab customer orders page khole:
1. Client-side JS: `orders.forEach(o => socket.emit('joinOrderRoom', o._id))`
2. Server: har order ke liye us room mein join karta hai
3. Jab shopkeeper status update kare: `io.to('order:${id}').emit('orderStatusUpdated', {status})`
4. Client: `socket.on('orderStatusUpdated', data => badge.textContent = data.status)`
5. Badge DOM mein update hota hai — bina page reload ke

### Q19: Notification sound kaise play hoti hai bina koi audio file ke?
**A:** Web Audio API use ki hai:
```js
const ctx = new AudioContext();
const osc = ctx.createOscillator();    // Tone generator
const gain = ctx.createGain();          // Volume control
osc.connect(gain);
gain.connect(ctx.destination);
osc.frequency.value = 880;             // Hz — musical note A5
osc.type = 'sine';                     // Smooth wave
gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5); // Fade out
osc.start(); osc.stop(ctx.currentTime + 0.5);
```
Koi MP3/WAV file nahi — browser mein directly sound generate hota hai.

### Q20: `customerStyles.ejs` aur `customerNav.ejs` partial kyun banaye? Direct har file mein kyun nahi likha?
**A:** **DRY Principle** — Don't Repeat Yourself. CSS aur navbar 3+ views mein same tha. Agar ek jagah change karna ho (e.g., navbar mein naya link add karna), toh sirf ek file change karni hogi. `<%- include('../layouts/customerStyles') %>` se EJS wo partial inject kar deta hai har view mein at build time.

---

## 🏠 Landing Page & Theme System (Latest)

### Kya Banaya?
Ab `localhost:3000` pe ek **beautiful landing page** dikhti hai — pehle direct `/login` pe redirect hota tha. Ab dono roles ka option milta hai — **Shop Owner** aur **Customer** — side-by-side cards mein.

### Dark/Light Theme Toggle
- **`src/public/js/theme.js`** — Shared theme manager (IIFE pattern)
- `localStorage` mein theme save hoti hai (`easyshop-theme` key)
- Saare pages pe `data-theme="dark"` ya `"light"` attribute `<html>` tag pe set hota hai
- CSS variables (like `--bg`, `--surface`, `--text`, `--primary`) dono themes ke liye alag values rakhte hain
- Toggle button ☀️/🌙 — click karo toh smooth transition hota hai (CSS `transition: background 0.3s, color 0.3s`)

### Files Created/Modified
| File | Purpose |
|---|---|
| `src/views/index.ejs` | **NEW** — Landing page with hero, two role cards, features grid |
| `src/public/js/theme.js` | **NEW** — Shared theme toggle with localStorage |
| `src/views/login.ejs` | **MODIFIED** — Added back button to `/`, theme toggle button |
| `src/views/customer/login.ejs` | **MODIFIED** — Added back button, theme toggle |
| `src/views/customer/register.ejs` | **MODIFIED** — Added back button, theme toggle |
| `src/views/layouts/customerStyles.ejs` | **MODIFIED** — Added light theme CSS variables |
| `src/views/layouts/customerNav.ejs` | **MODIFIED** — Added theme toggle button in navbar |
| `src/app.js` | **MODIFIED** — Root route now renders `index.ejs` landing page |

---

## 🔑 Invite Code System

### Shopkeeper Side — inviteCode
- **User model** (`models/User.js`) mein naya field add kiya:
```js
inviteCode: {
    type: String, unique: true, sparse: true,
    default: () => crypto.randomBytes(3).toString('hex').toUpperCase()
}
```
- Jab shopkeeper register kare → automatically 6-char alphanumeric code generate hota hai (e.g., `A3F7B2`)
- **Settings API:**
  - `GET /settings/invite-code` → current invite code return karta hai
  - `POST /settings/regenerate-invite-code` → naya unique code generate karta hai

### Customer Side — joinedShops
- **Customer model** (`models/Customer.js`) mein naya field:
```js
joinedShops: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
```
- Customer dashboard pe "Join a Shop" button → modal opens → 6-char code enter karo
- `POST /customer/join-shop` → inviteCode se shop dhundho → `$push` shopId to joinedShops
- `POST /customer/leave-shop/:shopId` → `$pull` shopId from joinedShops

### Storefront Protection
- `/shop/:username` ab **protected** hai:
  1. Customer logged in nahi → redirect to `/customer/login`
  2. Customer logged in but shop join nahi ki → show "Invite Required" page (`shop/notJoined.ejs`)
  3. Customer logged in AND shop joined → storefront dikhao

### Files Created/Modified
| File | Purpose |
|---|---|
| `src/models/User.js` | **MODIFIED** — inviteCode field add kiya |
| `src/models/Customer.js` | **MODIFIED** — joinedShops array add kiya |
| `src/controllers/settingsController.js` | **NEW** — getInviteCode + regenerateInviteCode |
| `src/routes/settings.js` | **NEW** — `/settings/invite-code`, `/settings/regenerate-invite-code` |
| `src/controllers/customerDashController.js` | **MODIFIED** — joinShop, leaveShop functions add kiye |
| `src/controllers/shopController.js` | **MODIFIED** — getStorefront mein joinedShops check add kiya |
| `src/views/shop/notJoined.ejs` | **NEW** — "Invite Required" page |
| `src/views/customer/dashboard.ejs` | **MODIFIED** — Join Shop modal, joined shops grid |
| `src/views/customer/profile.ejs` | **MODIFIED** — Joined shops list with "Leave" button |
| `src/routes/customerAuth.js` | **MODIFIED** — join-shop, leave-shop routes add kiye |

---

## 🎤 Additional Viva Questions (Invite Code & Theme)

### Q21: Invite code kaise generate hota hai? `crypto.randomBytes(3)` kyun?
**A:** `crypto.randomBytes(3)` → 3 bytes of random data → `.toString('hex')` → 6 hex characters → `.toUpperCase()` → e.g., `A3F7B2`. 3 bytes = 16^6 = ~16 million combinations — enough for uniqueness. Mongoose `default` function mein hai toh register ke waqt auto-generate hota hai.

### Q22: Invite code system se kya fayda? Public storefront se better kyun?
**A:** Privacy aur security:
- Shopkeeper decide karta hai ki kaun access kare — WhatsApp se code share karo
- Customers sirf joined shops se order kar sakte hain — no random browsing
- Shopkeeper kisi ko remove karna chahe toh code regenerate kar sakta hai
- Real-world scenario: local dukan → sirf regular customers ko access

### Q23: `sparse: true` index ka kya matlab hai User model mein?
**A:** `unique: true` + `sparse: true` ka matlab: jo documents mein inviteCode hai woh unique hona chahiye, BUT agar kisi document mein inviteCode nahi hai (null/undefined) toh usko skip karo. Bina `sparse` ke, multiple null values unique constraint tod deti hain.

### Q24: Theme toggle kaise kaam karta hai bina page reload ke?
**A:** 
1. `theme.js` IIFE pattern se load hoti hai (immediately invoked)
2. `localStorage.getItem('easyshop-theme')` se current theme read karo
3. `document.documentElement.setAttribute('data-theme', theme)` — HTML tag pe attribute set karo
4. CSS variables jo `[data-theme="dark"]` aur `[data-theme="light"]` ke andar defined hain, woh automatically switch ho jaate hain
5. `transition: background 0.3s` se smooth color change dikhta hai
6. Button icon bhi toggle hota hai: ☀️ ↔ 🌙

### Q25: Storefront protection mein 3 layers kaunsi hain?
**A:**
1. **Layer 1 — Auth check:** `if (!req.session.customerId)` → redirect to `/customer/login`
2. **Layer 2 — Membership check:** `customer.joinedShops.some(s => s.toString() === shop._id.toString())` → nahi toh `notJoined.ejs` render
3. **Layer 3 — Stock check:** `Product.find({ stock: { $gt: 0 } })` → sirf in-stock products dikhao
Yeh defense-in-depth approach hai — har level pe validation.

---
---

## 🔄 Seller URL Migration

### Kya Kiya?
Saare seller routes ko `/seller/` prefix ke under move kiya — pehle `/login`, `/dashboard`, `/profile`, `/orders` tha, ab sab `/seller/login`, `/seller/dashboard`, etc.

### Changes Summary
| Before | After |
|---|---|
| `/login` | `/seller/login` |
| `/register` | `/seller/register` |
| `/dashboard` | `/seller/dashboard` |
| `/profile` | `/seller/profile` |
| `/orders` | `/seller/orders` |
| `/onboarding` | `/seller/onboarding` |
| `/logout` | `/seller/logout` |

### Files Updated
- `app.js` — Route mounting: `app.use('/seller', authRoutes)`, `app.use('/seller', productRoutes)`, etc.
- `authMiddleware.js` — Redirect changed to `/seller/login`
- `authController.js` — Login redirect → `/seller/dashboard`, logout → `/seller/login`
- `productController.js` — Redirects → `/seller/dashboard`
- `ordersController.js` — Redirect → `/seller/orders`
- `login.ejs` — ALL 8 fetch URLs updated to `/seller/...`
- `dashboard.ejs` — Navbar links, logout, 5 fetch API calls updated
- `profile.ejs` — Navbar, form actions, 2 fetch URLs
- `orders/index.ejs` — Navbar links, form action
- `onboarding.ejs` — Skip link, form action
- `index.ejs` — Shop Owner card links
- `customer/login.ejs` — Shopkeeper login link

---

## 📊 Seller Dashboard Tabs System

### Kya Banaya?
Dashboard mein ab **3 tabs** hain — Inventory, Orders, Customers. Ek hi page pe sab manage karo.

### Tab 1: 📦 Inventory (Default)
- Existing product grid — koi change nahi
- Search + filter by category — same as before
- Add/Edit/Delete/Sell — sab pehle jaisa

### Tab 2: 🛒 Orders
- Sab incoming orders for this seller
- Har order mein: customer name, phone, items list, total amount, status badge, date
- Status dropdown (pending → confirmed → ready → delivered → cancelled)
- Update button → `POST /seller/orders/:orderId/status`
- Socket.io: order status update → customer ko real-time notification
- Socket.io: new order arrives → seller ko toast + beep sound → auto-reload

### Tab 3: 👥 My Customers
- List of customers who joined via invite code
- `Customer.find({ joinedShops: sellerId })` — MongoDB array query
- Har customer mein: name, email, phone, join date, total orders, total revenue
- Search/filter by name (client-side filtering)

### Invite Code Box
- Prominent dashed box with 6-char code in big monospace font
- 📋 Copy Code → `navigator.clipboard.writeText()`
- 💬 Share on WhatsApp → `wa.me/?text=...` deep link
- 🔄 Regenerate Code → `POST /seller/settings/regenerate-invite-code`

---

## 💬 Feedback System

### Model (`models/Feedback.js`)
```js
{
    type: { enum: ['feedback', 'report'] },
    fromType: { enum: ['seller', 'customer'] },
    fromId: ObjectId,
    message: String,
    status: { enum: ['pending', 'reviewed', 'resolved'], default: 'pending' }
}
```

### Flow
1. Seller dashboard pe floating "💬 Feedback" button (bottom-right)
2. Click → modal opens with type dropdown + message textarea
3. Submit → `POST /feedback/submit` → MongoDB save
4. Works for both seller and customer (checks session)

### Files Created
| File | Purpose |
|---|---|
| `models/Feedback.js` | Feedback schema |
| `routes/feedback.js` | `/feedback/submit` endpoint |

---

## 🛡 Seller Model Updates

### isBlocked Field
```js
isBlocked: { type: Boolean, default: false }
```
- Default `false` — future use for admin to block sellers
- Added to `models/User.js`

---

## 🎤 Viva Questions (Seller Migration & Tabs)

### Q26: URL migration mein `/seller/` prefix kyun lagaya?
**A:** Clean separation of roles:
- `/seller/*` — shopkeeper routes
- `/customer/*` — customer routes
- `/shop/*` — public storefront
- `/feedback/*` — shared
Isse role-based access control (RBAC) aur middleware application easy hota hai.

### Q27: Dashboard mein 3 tabs kaise kaam karte hain without page reload?
**A:** Client-side tab switching:
1. `switchTab('orders', this)` function call hota hai
2. Sab `section-*` divs ko `display:none` karo
3. Selected tab ka div `display:''` karo
4. Button pe `.active` class toggle karo
No AJAX call — data already SSR mein render ho chuka hai. Instant switch.

### Q28: Feedback system mein seller aur customer dono kaise handle karte ho ek hi route se?
**A:** Session check:
```js
if (req.session.user) → fromType = 'seller', fromId = req.session.user.id
else if (req.session.customerId) → fromType = 'customer', fromId = req.session.customerId
```
Mongoose `refPath` use karta hai — `fromType` field decide karta hai ki `fromId` kis model ka reference hai.

### Q29: Socket.io se new order ka real-time notification kaise aata hai seller ko?
**A:**
1. Seller dashboard pe: `socket.emit('joinShopRoom', shopId)` → joins `shop:${shopId}` room
2. Customer order place kare → server pe `io.to('shop:${shopId}').emit('newOrder', data)`
3. Seller ka browser pe: `socket.on('newOrder')` → toast + beep sound + auto-reload after 3s
4. Beep: `AudioContext` API — `OscillatorNode` se 880Hz sine wave 0.3s ke liye

### Q30: `Customer.find({ joinedShops: sellerId })` kaise kaam karta hai?
**A:** MongoDB automatically array fields ke andar search karta hai. Agar `joinedShops` array mein `sellerId` present hai, toh wo document match hoga. Yeh `$in` operator ke barabar hai implicitly. Mongoose automatically ObjectId convert kar leta hai.

---

## 🎨 Complete UI/UX Redesign — Seller Dashboard & Profile (v6)

### Design System (`views/layouts/sellerStyles.ejs`)
- Shared EJS partial with all CSS variables, component styles, responsive rules
- Colors: `--bg: #0A0A0F`, `--bg-card: #12121A`, `--accent: #6C63FF`, `--accent2: #00D4FF`
- Typography: Inter font via Google Fonts
- Components: navbar, stats, tabs, tables, modals, buttons, badges, product grid, accordions
- Fully responsive with mobile breakpoints

### Dashboard Redesign
- **Navbar**: Sticky glassmorphism, EasyShop logo, notification bell with dropdown, avatar chip, hamburger menu
- **Stats Row**: 4 glassmorphism cards with gradient top borders (purple/blue/green/red)
- **Invite Code**: Sleek card with gradient text, Copy/WhatsApp/Regenerate buttons
- **Tab System**: Pill-style tabs that actually switch content via JS (no page reload)
- **Inventory Tab**: Product grid with hover actions (edit/delete), stock badges, sell input
- **Orders Tab**: Full table with Order ID, Customer, Items, Total, Status badge, Date, Action dropdown
- **Customers Tab**: Table with Name, Email, Phone, Joined, Orders, Revenue + search bar

### Profile Redesign
- **Left Panel**: Profile card with gradient avatar, name, email, category badge, member since, invite code
- **Right Panel**: 6 stat cards (Products, Inventory, Value, Orders, Customers, Revenue)
- **Accordions**: Smooth open/close animation — Inventory table, Business Info form, Account Security (OTP password), Help
- **Feedback Section**: Two cards (Send Feedback green, Report Issue red) → modal with textarea → `POST /feedback/submit`
- Feedback button removed from dashboard, moved to profile page

### Viva Q31: CSS Variables kyun use kiye? Inline styles se kya fayda?
**A:** CSS variables se ek jagah change karo, poore app mein reflect hota hai. `sellerStyles.ejs` ek shared partial hai — dashboard aur profile dono include karte hain. DRY principle + consistent theming + easy dark/light mode switching.

---

*Last Updated: 19 May 2026 — v6 (Complete UI/UX Redesign)*
*Project: EasyShop — BEE-1 Sem-4 Final Eval*
