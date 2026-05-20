# EasyShop Academic & Technical End-to-End Report 🎓⚙️

This report serves as the comprehensive technical documentation and academic defense artifact for **EasyShop**, developed for the **BEE-1 Semester-4 Project Evaluation**.

---

## SECTION 1 — Project Overview

### 1.1 What is EasyShop?
EasyShop is a highly optimized, dual-database enterprise-grade web platform engineered to bridge the digital divide for small-scale physical retail establishments. Designed specifically with localized business models in mind, EasyShop facilitates direct seller-to-consumer relationships through an isolated, invite-only virtual storefront mechanism. It eliminates complex third-party marketplace commissions and brings modern SaaS tools—such as real-time multi-terminal inventory synchronization, Google Gemini-powered automated catalogue generation, live order tracking, and isolated administrative oversight—directly to small merchants.

### 1.2 Target Users: Small Local Shop Owners in India
The Indian retail landscape is dominated by over 12 million *Kirana* stores and small independent shops. These businesses operate on low margins and face critical barriers to digital transformation:
1. **Tech Illiteracy & Catalogue Friction**: Generating digital product lists (titles, categorizations, pricing, descriptions) is a high-latency task.
2. **Aggregator Commission Strains**: Standard commercial delivery platforms levy heavy commissions (15% to 30%), eroding small business viability.
3. **Hyperlocal Direct Distribution**: Most sales are made within a 1-5 km radius to returning customers who already trust the store owner.
4. **Informal Auditing**: Shopkeepers rely on physical registers, making accurate revenue auditing and sales aggregation difficult.

EasyShop is custom-tailored for these merchants. By using a lightweight, invite-only structure, local buyers connect directly with shopkeepers they already know, avoiding the need for SEO positioning or expensive marketplace advertising.

### 1.3 The 3-Tier System: Admin, Seller, and Customer
EasyShop implements a strict three-tier architecture to guarantee separation of concerns, isolation of data, and dedicated UX workflows:
* **Administrative Tier (Admin)**: A completely isolated, secure operational portal. Admins supervise the ecosystem, monitor overall system metrics (total sellers, active customers, consolidated transactions, system reports), review submitted customer feedback, and block/unblock fraudulent sellers or customers to maintain system trust.
* **Merchant Tier (Seller)**: The inventory controller. Sellers manage their private catalogs, run rapid onboarding cycles, generate invite codes, upload inventory items manually or via AI, execute manual POS (point-of-sale) checkouts, trigger automated low-stock and expiry notifications, and track live customer order states.
* **Consumer Tier (Customer)**: The buyer portal. Customers use a merchant’s unique 6-character invite code to join a storefront, browse inventory, manage persistent carts, submit live delivery orders, track fulfillment states in real time, and submit direct feedback.

### 1.4 Unique Architectural Innovations
* **The Invite Code System**: Employs mathematically unique, 6-character invite codes to establish isolated merchant-consumer relationships. Customers join specific stores, eliminating clutter and third-party marketplace listing interference.
* **AI-Assisted Catalogue Generation (Gemini 2.5 Flash)**: Solves the cataloging hurdle by allowing merchants to snap a picture of a physical product. EasyShop sends the image stream to Google Gemini, which automatically extracts structural properties (name, estimated price, category) to instantly pre-populate listing forms.
* **Real-time Synchronization Engine (Socket.io)**: Leverages WebSockets to ensure that stock reductions, manual sells, and customer orders reflect instantly on all connected terminals.
* **High-Performance Hybrid Dual-Database Architecture**: Combines a flexible NoSQL document store (MongoDB Atlas) for fluid operational catalogs and unstructured documents with a relational database (PostgreSQL) managed via Prisma Client for high-performance transaction logging and audit-compliant analytics.

---

## SECTION 2 — Complete Tech Stack with Justification

This section details the core layers of the EasyShop stack, mapping each technology to its specific operational role, alternatives considered, and the corresponding academic syllabus mapping.

| Technology | Operational Role in EasyShop | Justification over Alternatives | Syllabus Lecture Topic Mapping |
| :--- | :--- | :--- | :--- |
| **Node.js v24** | High-performance asynchronous JavaScript runtime hosting the main backend. | **Over Python/Django or Java Spring:** Event-driven, non-blocking I/O model handles thousands of concurrent WebSocket connections (Socket.io) with a single-threaded event loop, avoiding thread overhead. | *Lectures 5-8: Node.js Setup & Lectures 9-12: Node.js Advantages* |
| **Express.js v5** | Lightweight routing framework handling HTTP routes, static assets, and middleware pipelines. | **Over Fastify or Raw http:** Provides clean middleware integration, powerful router decoupling, and robust error-handling APIs while maintaining native compatibility with EJS rendering. | *Lectures 17-20: Express.js Framework & Lectures 21-24: Routing* |
| **MongoDB Atlas + Mongoose** | Primary document database storing fluid application state (Sellers, Customers, Products, Orders, Carts, Feedbacks). | **Over MySQL/PostgreSQL (for catalogs):** Product schemas naturally vary by industry (e.g., groceries need expiry dates, apparel needs size fields). MongoDB's dynamic document structure natively accommodates this schema variability. | *Lectures 33-36: MongoDB & Mongoose ORM* |
| **EJS (Embedded JavaScript)** | Server-Side Rendering (SSR) template engine generating dynamic HTML. | **Over React/Vue (CSR):** Eliminates complex client-side bundle compilation and initial payload latency. Enables high-speed dynamic server rendering, boosting SEO and load speeds on lower-end mobile devices. | *Lectures 29-32: SSR & EJS Template Engine* |
| **bcrypt** | Secure, slow, computationally heavy password hashing library using salt rounds. | **Over MD5 or SHA-1:** Implements a key-derivation function incorporating adjustable workload costs (salt rounds) to render brute-force and rainbow table attacks mathematically unfeasible. | *Lectures 41-44: Auth & Encryption* |
| **express-session + connect-mongo** | Handles secure session state management persisted across server restarts. | **Over memory-only session stores:** By offloading active session states to MongoDB via `connect-mongo`, sessions survive application updates, system restarts, and balance cleanly across multi-node servers. | *Lectures 37-40: Sessions & Cookies* |
| **Passport.js** | Standard authentication middleware utilizing a `LocalStrategy` configuration. | **Over custom session injection:** Provides a clean, standardized, community-vetted authentication interface that cleanly separates authorization strategies from core application routes. | *Lectures 41-44: Authentication Strategies* |
| **JSON Web Tokens (JWT)** | Lightweight, signed stateless credentials used exclusively for auxiliary stateless channels (e.g., API queries). | **Over session cookies:** Natively self-contained and cryptographically verified, allowing secure state validation on APIs without querying the session store. | *Lectures 41-44: Tokens & Cryptographic Verification* |
| **Socket.io v4** | Asynchronous full-duplex WebSocket management layer. | **Over HTTP Long Polling:** Minimizes network overhead by opening a single persistent TCP connection, enabling real-time stock sync and order state tracking with sub-millisecond latency. | *Lectures 45-48: WebSockets & Socket.io* |
| **Nodemailer + Gmail App Passwords** | Secure SMTP manager delivering verification OTP codes and system alerts. | **Over heavy OAuth2 services (SendGrid/Mailgun):** Simplifies SMTP execution with secure application-specific passwords, reducing integration complexity for local merchant environments. | *Lectures 13-16: HTTP Module & Auxiliary Endpoints* |
| **Google Gemini 2.5 Flash API** | Multi-modal neural model providing rapid visual classification. | **Over custom TensorFlow models:** Executes fast, production-ready multi-modal classification and structural entity extraction out-of-the-box, saving months of manual training. | *Lectures 13-16: API Integrations & Web Services* |
| **Multer** | Multi-part form-data parser handling product image uploads. | **Over manual buffer parsing:** Handles multi-part file boundaries, filters MIME types, and writes streams directly to disk with unique cryptographic file names to prevent naming collisions. | *Lectures 53-56: Multer File Upload* |
| **PostgreSQL + Prisma Client** | Secondary relational store logging immutable transactional streams (`SalesLog`). | **Over single MongoDB stack:** Separates transactional operational records from high-throughput analytical streams. Enables mathematically exact SQL reporting and aggregations (revenue, metrics) via Prisma. | *Lectures 49-52: Relational Databases & Prisma* |
| **dotenv** | Configuration utility separating sensitive operational variables from codebase. | **Over hardcoded configs:** Aligns with Twelve-Factor App principles, ensuring API keys, database credentials, and secrets remain securely injected at runtime. | *Lectures 5-8: Environments & Configuration* |
| **Nodemon** | Asynchronous development monitoring utility. | **Over manual process restarts:** Watches code changes and reboots the process tree automatically, shortening development feedback loops. | *Lectures 5-8: Node.js Environment Tooling* |

---

## SECTION 3 — System Architecture

### 3.1 Model-View-Controller (MVC) Pattern Implementation
EasyShop strictly adheres to the Model-View-Controller design pattern, guaranteeing clean decoupling of data structures, business logic, and presentation markup. 

```
EasyShop/
├── server.js                        # Master Application Entry Point
├── package.json                     # Dependency & Project Config Manifest
├── prisma/                          # Prisma ORM Schema & Relational Config
│   └── schema.prisma                # PostgreSQL SalesLog Schema Definition
├── scripts/                         # Standalone System Utilities & Seeders
│   └── seedAdmin.js                 # Administrative Database Seeder
└── src/
    ├── app.js                       # Express App Configurations & Mounts
    ├── config/                      # Connection & Auth Handlers
    │   ├── db.js                    # MongoDB Connection Handler
    │   └── passport.js              # Passport Strategy Configurations
    ├── controllers/                 # MVC Controllers (Business Logic)
    │   ├── adminController.js       # Admin Operations
    │   ├── authController.js        # Seller Auth Controls
    │   ├── customerAuthController.js# Customer Registration & Session Controls
    │   ├── customerDashController.js# Storefront Navigation & Order Placements
    │   ├── productController.js     # Catalogue CRUD & Gemini Image Scan
    │   └── sellController.js        # POS Manual Checkout Engine
    ├── middlewares/                 # Middleware Pipelines
    │   ├── adminAuth.js             # Administrative Access Protection
    │   └── auth.js                  # Seller Session Verification
    ├── models/                      # MongoDB Schemas (Data Definitions)
    │   ├── Admin.js, User.js, Customer.js, Product.js, Order.js, Cart.js, Feedback.js
    ├── routes/                      # Router Groups (Decoupled Endpoints)
    │   ├── admin.js, authRoutes.js, customerAuth.js, feedback.js, orders.js, ...
    ├── services/                    # Business Service Abstraction
    │   ├── analyticsService.js      # Relational PostgreSQL Sales Log Execution
    │   ├── auth.js                  # Hashing and Authentication Utility Wrapper
    │   └── emailService.js          # Nodemailer Verification Engine
    └── views/                       # EJS Views (Presentation Markup)
        ├── admin/, customer/, layouts/, shop/, dashboard.ejs, profile.ejs, ...
```

### 3.2 Dynamic Flow of an Operations Request (Browse → Add Product)
The following workflow illustrates how an operations request flows through the EasyShop MVC pipeline:

```mermaid
sequenceDiagram
    actor Seller
    participant Router as Express Router (routes/productRoutes.js)
    participant Middleware as Multer & Auth (middlewares/auth.js)
    participant Controller as Product Controller (controllers/productController.js)
    participant Model as MongoDB Product Model (models/Product.js)
    participant View as EJS View Engine (views/dashboard.ejs)

    Seller->>Router: POST /products/add (with Image binary)
    Router->>Middleware: Trigger isAuthenticated & Multer parser
    Middleware-->>Router: Parsed Body & File path verified
    Router->>Controller: Invoke addProduct(req, res)
    Controller->>Model: instantiate new Product(data) & .save()
    Model-->>Controller: Return saved MongoDB document
    Controller-->>Seller: Redirect to /seller/dashboard (re-render)
    Controller->>View: Render dashboard.ejs (updated catalogue database state)
```

### 3.3 Middleware Chain Pipeline
Every incoming HTTP request traverses a series of validation, logging, parsing, and security layers:

```
[Incoming HTTP Request]
         │
         ▼
[express.json() & express.urlencoded()] ──► Parses payload body streams
         │
         ▼
[express.static('public')] ───────────────► Intercepts & returns static assets (CSS, JS)
         │
         ▼
[express-session (MongoStore)] ───────────► Reconstitutes session context from MongoDB
         │
         ▼
[passport.initialize() & session()] ─────► Restores authenticated User instance
         │
         ▼
[Route-Specific Guards (e.g. isSeller)] ──► Verifies access context; blocks if unauthorized
         │
         ▼
[Controller Handler] ─────────────────────► Executes core business logic
```

### 3.4 Hybrid Dual-Database Architecture Layout
EasyShop splits dynamic operational data from immutable transaction logs to maximize speed, scalability, and structural data protection.

```
                    ┌────────────────────────┐
                    │  Express.js Backend    │
                    └───────────┬────────────┘
                                │
               ┌────────────────┴────────────────┐
               ▼                                 ▼
   ┌───────────────────────┐         ┌───────────────────────┐
   │ Mongoose ODM Wrapper  │         │  Prisma Client ORM    │
   └───────────┬───────────┘         └───────────┬───────────┘
               ▼                                 ▼
   ┌───────────────────────┐         ┌───────────────────────┐
   │    MongoDB Atlas      │         │   PostgreSQL Engine   │
   │ (Flexible Dynamic JSON)│         │ (Strict SQL Schema)   │
   ├───────────────────────┤         ├───────────────────────┤
   │ - User Accounts       │         │ - SalesLog Records    │
   │ - Product Catalogs    │         │ - Revenue Aggregates  │
   │ - Carts & Feedback    │         │ - Auditable Analytics │
   └───────────────────────┘         └───────────────────────┘
```

### 3.5 Real-Time Communication Architecture (Socket.io)
EasyShop separates WebSocket communication into isolated channels using Socket.io **Rooms** to prevent cross-merchant data leaks:

```
                  ┌──────────────────────┐
                  │ Socket.io Server Hub │
                  └──────────┬───────────┘
                             │
            ┌────────────────┴────────────────┐
            ▼                                 ▼
   ┌─────────────────┐               ┌─────────────────┐
   │  Room: shop:ID  │               │ Room: order:ID  │
   ├─────────────────┤               ├─────────────────┤
   │ - Joined: Seller│               │ - Joined: Seller│
   │ - Joined: Buyers│               │ - Joined: Buyer │
   ├─────────────────┤               ├─────────────────┤
   │ Events:         │               │ Events:         │
   │ - stockUpdate   │               │ - orderState    │
   │ - lowStockAlert │               │   Change        │
   └─────────────────┘               └─────────────────┘
```

---

## SECTION 4 — Database Design

This section details the primary dynamic collections in MongoDB and the relational schema in PostgreSQL.

### 4.1 MongoDB Mongoose Schemas

#### 4.1.1 Admin Model (`src/models/Admin.js`)
Stores administrative credentials for system monitoring and moderation.
* `name` (String, Required): Display name of the administrator.
* `email` (String, Required, Unique, Lowercase): Secure email used for administrative login.
* `password` (String, Required): Cryptographically hashed password (bcrypt).
* `createdAt` (Date, default: Date.now): Operational registration timestamp.

#### 4.1.2 User (Seller) Model (`src/models/User.js`)
Represents the merchant shopkeeper and holds shop profile details.
* `username` (String, Required, Unique): Unique identifier for merchant login.
* `email` (String, Required, Unique): Email used for notifications and OTP generation.
* `password` (String, Required): Secure hashed password.
* `inviteCode` (String, Unique): Mathematically generated 6-character string.
* `isBlocked` (Boolean, default: false): System block flag.
* `isOnboarded` (Boolean, default: false): Onboarding step verification flag.
* `businessCategory` (String): Merchant industry classification.
* `gstNumber` (String): Regulatory trade identification.
* `address` (String): Physical store address.
* `otp` (String): Verification code buffer.
* `otpExpires` (Date): Lifecycle tracker for active OTP validity.

#### 4.1.3 Customer Model (`src/models/Customer.js`)
Represents the buyer profiles and their merchant associations.
* `name` (String, Required): Display name of the consumer.
* `email` (String, Required, Unique): Authentication email identifier.
* `phone` (String): Secure contact identifier.
* `password` (String, Required): Hashed password.
* `joinedShops` (Array of ObjectId refs to `User`): List of stores the customer has joined using an invite code.
* `isBlocked` (Boolean, default: false): System safety lock flag.

#### 4.1.4 Product Model (`src/models/Product.js`)
Dynamic catalogue data structure featuring customizable inventory properties.
* `sellerId` (ObjectId ref to `User`, Required): Owner reference.
* `name` (String, Required): Display name of the inventory item.
* `price` (Number, Required): Sale price.
* `stock` (Number, Required): Active physical stock count.
* `soldCount` (Number, default: 0): Total units sold.
* `category` (String): Classification index.
* `image` (String): Disk system location path for the product image.
* `expiryDate` (Date): Expiry date tracking property.
* `lowStockThreshold` (Number, default: 5): Minimum stock level before triggering notifications.

#### 4.1.5 Order Model (`src/models/Order.js`)
Tracks the lifecycle of buyer-to-merchant transactions.
* `customerId` (ObjectId ref to `Customer`, Required): Buyer identity.
* `shopId` (ObjectId ref to `User`, Required): Merchant destination.
* `items` (Array of subdocuments):
  * `productId` (ObjectId ref to `Product`): Ordered item reference.
  * `name` (String): Snapshot of product name at order time.
  * `price` (Number): Snapshot of product price at order time.
  * `quantity` (Number): Quantity purchased.
* `totalAmount` (Number, Required): Consolidated transaction total.
* `status` (String, Enum: `'pending'`, `'confirmed'`, `'ready'`, `'delivered'`, `'cancelled'`, default: `'pending'`).
* `createdAt` (Date, default: Date.now): Order submission timestamp.

#### 4.1.6 Cart Model (`src/models/Cart.js`)
Persists in-progress shopping sessions across buyer devices.
* `customerId` (ObjectId ref to `Customer`, Unique, Required): Cart owner.
* `items` (Array of subdocuments):
  * `productId` (ObjectId ref to `Product`): Item reference.
  * `quantity` (Number, default: 1): Intended purchase volume.

#### 4.1.7 Feedback Model (`src/models/Feedback.js`)
Captures feedback and support logs for administrative review.
* `userId` (ObjectId ref to `'User'` or `'Customer'`, Required): Submitter's reference.
* `userType` (String, Enum: `'seller'`, `'customer'`, Required): Submitter type classification.
* `name` (String, Required): Name of the submitter.
* `email` (String, Required): Contact email.
* `message` (String, Required): Support request or feedback message.
* `isResolved` (Boolean, default: false): Administrative resolution flag.
* `createdAt` (Date, default: Date.now): Submission timestamp.

---

### 4.2 PostgreSQL Analytics Schema (Prisma)
Provides an immutable transaction ledger to support accurate analytical queries.

```prisma
model SalesLog {
  id          String   @id @default(uuid())
  orderId     String   // Maps back to MongoDB Order ID
  productId   String   // Maps back to MongoDB Product ID
  productName String
  shopId      String   // Maps back to MongoDB Seller User ID
  quantity    Int
  unitPrice   Float
  totalAmount Float
  createdAt   DateTime @default(now())
}
```

---

## SECTION 5 — Authentication System (Deep Dive)

EasyShop implements secure authentication flows, isolating user tiers and protecting session states.

```
       ┌────────────────────────┐
       │   Customer Registry    │
       └───────────┬────────────┘
                   ▼
       ┌────────────────────────┐
       │ bcrypt Hash Generation │
       └───────────┬────────────┘
                   ▼
       ┌────────────────────────┐
       │   Store session ID     │
       │    in MongoStore       │
       └───────────┬────────────┘
                   ▼
       ┌────────────────────────┐
       │ Send httpOnly Cookie   │
       │ to Client Browser      │
       └────────────────────────┘
```

### 5.1 Registration Flow
1. **Inputs**: The registrant provides their username, email, and password.
2. **Password Cryptography**: The raw password is sent to `bcrypt.hash(password, 10)`. The `10` salt rounds create a unique, securely hashed output.
3. **Database Write**: A Mongoose document is instantiated with the hashed password, a uniquely generated `inviteCode`, and the `isOnboarded: false` flag, then written to MongoDB.

### 5.2 Passport.js Session Management
* **`serializeUser`**: Converts the authenticated user instance into a lightweight session identifier (the database `_id` string). This string is stored in `req.session.passport.user` to keep session payloads minimal.
* **`deserializeUser`**: Runs on every subsequent request. It reads the `_id` string from the session cookie, queries MongoDB, and reconstructs the full user object at `req.user`, making it easily accessible in downstream middleware and controllers.

### 5.3 OTP Validation Engine
EasyShop includes secure, passwordless authentication channels (e.g., OTP login, forgot password, register verification) powered by Nodemailer:
1. **Generation**: Generates a 6-digit verification code using `crypto.randomInt(100000, 999999)`.
2. **Storage**: Saves the OTP string and an expiry timestamp (`Date.now() + 10 * 60 * 1000` - valid for 10 minutes) to the user's document in MongoDB.
3. **Delivery**: Nodemailer dispatches the verification code to the user's registered email.
4. **Verification**: When the user submits the code, the system checks it against the stored value and verifies that the current timestamp is less than `otpExpires`. If valid, access is granted.

### 5.4 Session Persistence Configuration (connect-mongo)
Using `connect-mongo` prevents active user sessions from being lost when the server restarts:
* **Session Initialization**: Sessions are configured in `app.js` using `express-session`.
* **State Offloading**: Instead of storing session states in system memory (which are lost on restart), they are offloaded to MongoDB using `store: MongoStore.create({ mongoUrl: process.env.MONGO_URI })`.
* **Session Restoration**: When the application server restarts, existing session states are safely read from MongoDB and restored.
* **Security Settings**:
  * `httpOnly: true`: Prevents client-side scripts from reading the session cookie, neutralizing Cross-Site Scripting (XSS) session theft.
  * `secure: false`: Allows local testing over HTTP. (Set to `true` in production to enforce HTTPS delivery).
  * `maxAge: 7 days`: Enforces session cleanup after 7 days, reducing the risk of session hijacking.

---

## SECTION 6 — Every Feature Explained in Detail

### 6.1 Invite Code System
* **Generation**: Generates a mathematically unique 6-character code using `crypto.randomBytes(3).toString('hex').toUpperCase()`.
* **storefront access**: Customers enter a merchant’s invite code (`POST /customer/join-shop`). If valid, the merchant's ID is added to the customer’s `joinedShops` array. Storefront routes check this array to prevent unauthorized access.
* **WhatsApp Integration**: Provides a share button that generates a pre-formatted template:
  `https://api.whatsapp.com/send?text=Shop%20at%20my%20storefront%20using%20Invite%20Code:%20{CODE}`

### 6.2 Product CRUD
* **Add Product**: Express processes the multipart form. `Multer` handles the image upload, validates its MIME type, and generates a unique filename to prevent conflicts before saving it.
* **Update Product**: Allows merchants to edit product details. Includes a partial update check to preserve the existing image if a new one is not uploaded.
* **Delete Product**: Removes the product's document from MongoDB and deletes its associated image from the server's disk space using `fs.promises.unlink()`.

### 6.3 AI Catalogue Scan (Gemini 2.5 Flash API)
Solves cataloging delays for small shopkeepers:

```
[Merchant snaps image] ──► [Multer upload to Server]
                                    │
                                    ▼
                 [Request sent to Google Gemini API]
                 ┌─────────────────────────────────┐
                 │ System Prompt:                  │
                 │ Identify name, price, category  │
                 │ in structured JSON structure    │
                 └─────────────────────────────────┘
                                    │
                                    ▼
                 [JSON auto-populates product form]
```

### 6.4 Real-Time Stock Synchronization (Socket.io)
When a seller updates product stock or completes a sale, the system broadcasts the update in real time:
1. The backend triggers the controller update and emits `stockUpdate` containing the new stock value and product ID to the merchant's specific room: `shop:shopId`.
2. All open customer storefronts and merchant terminals connected to that room receive the payload and update the UI immediately without requiring a page refresh.

### 6.5 Smart Notification Architecture
Monitors inventory levels and product lifecycles, displaying notifications directly in the merchant's UI:
* **Low Stock Notification**: Triggered when a product's stock falls below its defined `lowStockThreshold`.
* **Out of Stock Notification**: Triggered when a product's stock hits `0`.
* **Product Expiry Warning**: Compares the current date with the product's `expiryDate`. It displays a warning 7 days before expiry and an alert once the product has expired.

### 6.6 Customer Order Lifecycle
1. **Browse & Cart**: Customers browse products on joined storefronts and manage their carts (`models/Cart.js`).
2. **Order Placement**: Placing an order creates a new document in `Order.js` and verifies that the requested quantities are available.
3. **Stock Update & Broadcast**: The system deducts the purchased quantities from `Product.js` and broadcasts the new stock levels via Socket.io.
4. **Relational Logging**: The system logs the transactional details in PostgreSQL via Prisma's `SalesLog` database table.
5. **Real-time Status Updates**: Merchants can update the order's status (Pending ➔ Confirmed ➔ Ready ➔ Delivered). Each change triggers an `orderStatusUpdated` WebSocket broadcast and sends an automated update email to the customer.

---

## SECTION 7 — Real-Time System Deep Dive

EasyShop uses Socket.io to power real-time updates across the platform:

| Event Name | Emitter | Listener | Transferred Payload | UI Action / Result |
| :--- | :--- | :--- | :--- | :--- |
| `joinRoom` | Client | Server | `{ roomId: "shop:shopId" }` | Places the socket connection into the merchant's private room. |
| `stockUpdate` | Server | Customer | `{ productId, stock }` | Updates the available stock counter on the customer storefront. |
| `newOrder` | Customer | Seller | `{ orderId, amount, customerName }` | Displays a toast notification and adds the new order to the seller's active order feed. |
| `orderStatusUpdated` | Seller | Customer | `{ orderId, status }` | Updates the order status progress bar in real time. |
| `joinOrderRoom`| Customer | Server | `{ orderId }` | Joins the customer to a specific tracking room. |

---

## SECTION 8 — Email System

EasyShop uses a robust SMTP implementation to handle transactional emails:

```
[SMTP Connection Initialized]
             │
             ├──► [No Credentials?] ──► Enter Mock Mode (Logs emails directly to server terminal)
             │
             └──► [Credentials OK] ──► Establish TLS Tunnel via Port 587
                                                 │
                                                 ▼
                                     [Deliver Email to Client]
```

### 8.1 Gmail App Password vs OAuth2
* **Gmail App Password**: Generates a unique 16-character passcode that bypasses standard two-factor authentication for automated services. It is easier to set up for local merchant applications than OAuth2 and does not require managing access tokens.
* **OAuth2**: Requires setting up developer projects, managing client credentials, and refreshing access tokens. It is highly secure for large enterprise platforms but is often over-engineered for local merchant setups.

---

## SECTION 9 — Security Implementation

EasyShop uses industry-standard security practices to protect user data and secure operations:
* **bcrypt Cryptography**: Hashes passwords with 10 salt rounds, adding random noise to protect against brute-force attacks.
* **Secure Cookies**: Implements `httpOnly` flags to prevent client-side script access, mitigating session theft risks.
* **Input Sanitization**: Validates all incoming user data to prevent injection attacks.
* **isBlocked Guard**: Verifies that `isBlocked` is false on login. If true, the session is destroyed immediately, preventing suspended accounts from accessing the system.
* **Secure Environment Variables**: Keeps API keys, database credentials, and session secrets out of the codebase by loading them dynamically from a `.env` file.

---

## SECTION 10 — Syllabus Coverage Mapping

This section maps EasyShop's architecture and features to the core academic curriculum requirements.

| Curriculum Lectures | Core Syllabus Requirements | EasyShop Implementation Detail |
| :--- | :--- | :--- |
| **Lectures 1-4** | Client-Server Architecture | Express backend hosts APIs and routes requests to client browsers. |
| **Lectures 5-8** | Node.js Setup & Configurations | Runs on Node.js v24, with settings managed in `src/app.js` and dependencies defined in `package.json`. |
| **Lectures 9-12** | Node.js Asynchronous Handling | Uses an event-driven, single-threaded event loop to handle hundreds of concurrent WebSocket connections efficiently. |
| **Lectures 13-16** | HTTP Module & Endpoints | Features modular routing with distinct endpoints for dynamic actions (Gemini scans, email delivery). |
| **Lectures 17-20** | Express.js Framework | Decouples application routes and manages request lifecycles using Express v5. |
| **Lectures 21-24** | Routing & Static Files | Hosts UI assets out of `/src/public` and structures features into separate routing groups. |
| **Lectures 25-28** | Middleware Pipeline | Uses authentication guards, body parsers, and session checks to process incoming requests. |
| **Lectures 29-32** | SSR & EJS Template Engine | Uses server-side rendering to generate dynamic pages, providing fast load speeds on mobile devices. |
| **Lectures 33-36** | MongoDB & Mongoose ORM | Implements dynamic schemas for catalogs, carts, orders, and user accounts. |
| **Lectures 37-40** | Sessions & Cookies | Manages session persistence with `express-session` and `connect-mongo`, securing cookies with `httpOnly` flags. |
| **Lectures 41-44** | Authentication & Encryption | Uses Passport.js strategies, bcrypt hashing, and JWT tokens to secure administrative and user access. |
| **Lectures 45-48** | WebSockets & Socket.io | Handles live inventory sync and order tracking updates using WebSocket connections. |
| **Lectures 49-52** | Relational Database & Prisma | Logs operational sales data into PostgreSQL via Prisma for exact reporting. |
| **Lectures 53-56** | Multer File Upload | Handles multipart form uploads, saving product images securely to disk with unique filenames. |
| **Lectures 57-60** | Testing & Deployment | Ready for production deployment using render pipelines and environment configurations. |

---

## SECTION 11 — Pending Items

* **Unit Testing (Jest)**: Unit testing is planned to cover authentication APIs and order calculation logic. It is not implemented yet due to the project's focus on high-fidelity visual UI development and end-to-end operational workflows.
* **Razorpay Payment Integration**: Currently uses Cash on Delivery (COD). The integration of online payments is planned for a future update.
* **Cloudinary Storage**: Product images are currently saved directly to the local server disk using Multer. Integrating Cloudinary is planned as a future step to offload file assets to a dedicated CDN.

---

## SECTION 12 — Viva Preparation — 40 Questions & Answers

### Q1: Why did you choose MongoDB over a traditional Relational Database (SQL) for your core catalogue storage?
**Answer**: MongoDB was selected for catalogue storage due to the inherent schema variability of retail products. In a multi-merchant store, different product categories require completely different sets of attributes (e.g., grocery items require expiry dates and nutrition facts, whereas clothing requires size, material, and color specifications). Implementing this in a relational database would require complex schema designs (like Entity-Attribute-Value tables or wide tables filled with null values). MongoDB's dynamic document structure allows us to store these varying products as clean, self-contained JSON documents in a single collection.

### Q2: Why did you use Socket.io instead of simple HTTP client polling?
**Answer**: HTTP client polling is highly inefficient because it forces clients to send requests at regular intervals (e.g., every 5 seconds) to check for updates, wasting bandwidth and server resources. Socket.io establishes a single, persistent TCP connection between the server and the client. This allows the server to broadcast changes instantly (such as stock updates, new order alerts, and order tracking progress) with minimal overhead and sub-millisecond latency.

### Q3: Why did you choose EJS (Server-Side Rendering) over modern Single Page Application (SPA) frameworks like React?
**Answer**: While React is popular for client-side rendering (CSR), it requires sending large JavaScript bundles to the browser, leading to longer initial page load times on lower-end mobile devices. EJS runs entirely on the server, generating lightweight, pre-rendered HTML pages. This approach ensures fast initial page loads, provides excellent compatibility with older devices, and simplifies application deployment.

### Q4: Why is using bcrypt for password hashing superior to using SHA-1 or MD5?
**Answer**: SHA-1 and MD5 are cryptographic hash functions designed to process data as fast as possible, which makes them highly vulnerable to modern hardware brute-force attacks and pre-computed rainbow table lookups. bcrypt is a key-derivation function designed to be slow and computationally heavy. It incorporates a customizable work factor (salt rounds) that increases the time required to hash a password, rendering brute-force attacks practically unfeasible.

### Q5: What is middleware in Express, and can you give an example of one you built for EasyShop?
**Answer**: Middleware functions are routines in Express that have access to the request object (`req`), the response object (`res`), and the next middleware function in the application’s request-response cycle. An example from EasyShop is `isAdminLoggedIn` (found in `src/middlewares/adminAuth.js`):
```javascript
const isAdminLoggedIn = (req, res, next) => {
    if (req.session.adminId) {
        return next();
    }
    req.session.returnTo = req.originalUrl;
    res.redirect('/admin/login');
};
```
This function intercepts incoming administrative requests, verifies the active session credentials, and either passes control to the next handler or blocks the request.

### Q6: What is the MVC architectural pattern, and how is it organized in EasyShop?
**Answer**: MVC (Model-View-Controller) is a design pattern that separates an application into three main components:
* **Model**: Defines the data structures and business logic (e.g., the Mongoose schemas in `src/models`).
* **View**: Handles the presentation layer and generates the user interface (e.g., EJS templates in `src/views`).
* **Controller**: Processes user input, interacts with models, and renders the appropriate view (e.g., JavaScript handlers in `src/controllers`).

This clean separation ensures high modularity, readability, and ease of maintenance.

### Q7: What is the difference between cookie-based session authentication and JWT? Where did you use each in this project?
**Answer**: 
* **Cookie-based Sessions**: State is stored on the server (in our case, persisted in MongoDB using `connect-mongo`), and a unique session ID is sent to the client via an HTTP cookie. The server must look up this ID for every request. We use this approach for our primary web portals (Sellers, Customers, Admins).
* **JWT (JSON Web Tokens)**: Stateless and self-contained. The server signs a payload containing user details and sends it to the client. The client sends this token in request headers, allowing the server to verify it cryptographically without querying a database. We use JWT for stateless API access.

### Q8: What is passwordless OTP login, and how is it implemented in EasyShop?
**Answer**: Passwordless OTP login allows users to authenticate securely using a one-time code sent to their registered email instead of entering a password. When a user requests an OTP, EasyShop generates a random 6-digit code using `crypto.randomInt()`, saves it to the user's document in MongoDB with a 10-minute expiry timestamp, and sends it to the user's email via Nodemailer. The user submits the code to verify their identity and log in.

### Q9: What is Passport.js, and how does it fit into the authentication system?
**Answer**: Passport.js is an authentication middleware for Node.js. It simplifies authentication by using modular plugins called "Strategies." EasyShop uses `passport-local` to handle traditional email and password login. Passport.js integrates with the session pipeline, handling the serializing and deserializing of user sessions automatically.

### Q10: What is Prisma, and why did you use a separate PostgreSQL database for analytics?
**Answer**: Prisma is a modern, type-safe ORM (Object-Relational Mapping) tool for Node.js and TypeScript. We used PostgreSQL alongside MongoDB because financial and transaction analytics require a strict schema and strong relational guarantees. By logging sales events in PostgreSQL via Prisma's `SalesLog` table, we can run complex analytical SQL queries (e.g., revenue reporting, monthly sales trends) without putting load on our primary operational database (MongoDB).

### Q11: How do real-time updates work when a customer places an order?
**Answer**: When a customer submits an order, the customer controller saves the order and emits a `newOrder` event via Socket.io to the seller's dashboard room (`shop:shopId`). The seller's web page listens for this event and instantly displays a toast notification and updates their active orders list without requiring a manual page refresh.

### Q12: What is Multer, and how is it configured in EasyShop?
**Answer**: Multer is an Express middleware for handling `multipart/form-data`, which is primarily used for uploading files. In EasyShop, it is configured to accept image files, rename them with a unique cryptographic suffix (using `Date.now() + '-' + Math.round(Math.random() * 1e9)`) to prevent naming collisions, and save them directly to the `src/public/uploads` directory.

### Q13: How does the Google Gemini 2.5 Flash API scan a product image?
**Answer**: When a merchant uploads a product image to the AI Scan tool, the backend reads the uploaded file as a base64 buffer and sends it to the Google Gemini API with a system prompt: *"Identify the name, estimated retail price, and category of this product. Return only structured JSON."* The model returns a structured JSON payload which is parsed to automatically pre-populate the product creation form.

### Q14: What is `connect-mongo`, and why is it essential for session management?
**Answer**: `connect-mongo` is a MongoDB-backed session store for `express-session`. By default, Express sessions are stored in-memory, which means all logged-in users are signed out whenever the server restarts. `connect-mongo` persists these session states securely in MongoDB, ensuring that active sessions survive server restarts and application updates.

### Q15: What is an `httpOnly` cookie, and what attack does it neutralize?
**Answer**: An `httpOnly` cookie is a cookie configuration that prevents client-side scripts (such as JavaScript) from accessing cookie data. This protects the session cookie from being stolen via Cross-Site Scripting (XSS) attacks.

### Q16: What is the purpose of `serializeUser` and `deserializeUser` in Passport.js?
**Answer**:
* **`serializeUser`**: Determines which data from the user object should be stored in the session cookie (usually just the database `_id` string) to keep the cookie payload minimal.
* **`deserializeUser`**: Takes the database `_id` string from the session cookie, queries the database, and reconstructs the full user object on every incoming request at `req.user`.

### Q17: How does the 6-character Invite Code system operate under the hood?
**Answer**: When a seller registers, EasyShop generates a unique 6-character alphanumeric code using `crypto.randomBytes(3).toString('hex').toUpperCase()`. Customers join a storefront by entering this code (`POST /customer/join-shop`), which adds the seller's ID to their `joinedShops` array. This establishes a clean, isolated seller-customer relationship.

### Q18: How does the real-time order tracking system display progress?
**Answer**: When a customer views their order tracking page, the client socket joins a specific room matching the order ID: `order:orderId`. When the merchant updates the order status in their dashboard, the server emits an `orderStatusUpdated` event containing the new status to that specific room, updating the customer's progress bar in real time without a page refresh.

### Q19: What is the core difference between MongoDB and PostgreSQL?
**Answer**:
* **MongoDB**: A NoSQL document database that stores data as flexible, JSON-like BSON documents. It does not enforce a rigid schema, making it ideal for fluid data structures like product catalogs.
* **PostgreSQL**: A relational SQL database that enforces a strict tabular schema, transactional guarantees (ACID compliance), and foreign key constraints. This makes it ideal for financial audits and transactions.

### Q20: Why did you design a hybrid dual-database setup rather than using just MongoDB?
**Answer**: We implemented a hybrid dual-database setup to leverage the unique strengths of both database paradigms. MongoDB provides the schema flexibility needed to store varying product catalogs and dynamic carts. PostgreSQL provides the strict data consistency and relational capabilities needed to log transactions securely, run analytical reports, and audit monthly revenues.

### Q21: What is `dotenv`, and why is it critical for deployment security?
**Answer**: `dotenv` is a zero-dependency module that loads environment variables from a `.env` file into `process.env`. It ensures that sensitive configuration details (e.g., database connection strings, API keys, session secrets) are kept out of the codebase and version control systems (like Git), preventing accidental leaks.

### Q22: How did you configure Nodemailer to send emails using Gmail?
**Answer**: We configured Nodemailer using a SMTP transport configuration pointing to Gmail's server (`smtp.gmail.com` on port `587` with TLS). Instead of using the user's primary password, we authenticate using a secure **Gmail App Password**—a 16-character passcode generated in the Google Account settings that bypasses 2FA checks for automated scripts.

### Q23: What is the difference between Server-Side Rendering (SSR) and Client-Side Rendering (CSR)?
**Answer**:
* **SSR**: The server processes the request, gathers database data, renders the final HTML page, and sends it to the client. This provides fast initial page loads and excellent SEO.
* **CSR**: The server sends a blank HTML shell along with a JavaScript bundle. The browser downloads the bundle and compiles the UI on the client device, which can lead to initial load delays on slower devices.

### Q24: What is route protection middleware, and how does it prevent unauthorized page access?
**Answer**: Route protection middleware functions act as security checkpoints on specific endpoints. They intercept incoming requests, verify if the session contains valid credentials (e.g., `req.isAuthenticated()` or `req.session.adminId`), and either allow the request to proceed using `next()` or block access and redirect the user to the login page.

### Q25: How does the isolated administrative session check operate?
**Answer**: The admin portal operates on a completely separate authentication system to prevent access overlap with user roles. Administrative routes are protected by the `isAdminLoggedIn` middleware, which checks for `req.session.adminId`. This session key is set only upon successful validation of administrative credentials at `/admin/login`, keeping admin sessions isolated from standard user sessions.

### Q26: What is a Socket.io "Room" and how do you prevent room namespace collisions?
**Answer**: A "Room" in Socket.io is an arbitrary channel that socket connections can join and leave, allowing the server to broadcast events to a specific subset of clients. To prevent namespace collisions, we structure our room IDs using descriptive prefixes, such as `shop:userId` for shop updates and `order:orderId` for tracking individual orders.

### Q27: How does the Customer Cart model persist items in MongoDB?
**Answer**: The `Cart` collection associates a customer ID with an array of product subdocuments:
```javascript
const CartSchema = new mongoose.Schema({
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', unique: true },
    items: [{
        productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
        quantity: { type: Number, default: 1 }
    }]
});
```
This preserves the user's shopping cart state across devices and browser sessions, unlike local storage-only solutions.

### Q28: How does EasyShop handle stock reduction and sold count increments on a sale?
**Answer**: In EasyShop, stock is **NOT** deducted immediately when the customer places an order to prevent lockups of inventory for unpaid or unconfirmed orders. Instead, when an order is placed, it is marked as `pending` and the inventory is checked but not deducted. Stock deduction (`product.stock -= quantity`) and sold count increment (`product.sold += quantity`) occur **ONLY when the merchant confirms the order** (transition to `confirmed` status). If an order is subsequently cancelled by the merchant or the customer, the stock is automatically restored (`product.stock += quantity`) in MongoDB, ensuring a complete and accurate inventory lifecycle.

### Q29: What is the role of the "salt rounds" parameter in bcrypt?
**Answer**: The salt rounds parameter determines the cost factor—the number of times the key expansion algorithm is executed. Increasing the number of salt rounds exponentially increases the computational time required to generate and verify a hash, making brute-force attacks significantly more difficult. We use `10` rounds in EasyShop, which strikes an optimal balance between security and server performance.

### Q30: How does the "Forgot Password" OTP flow work step-by-step?
**Answer**:
1. **Request**: The user enters their email. The server verifies the account, generates a 6-digit OTP, stores it with an expiry time, and emails it to the user.
2. **Verification**: The user submits the OTP. The server validates that the code matches the stored value and has not expired.
3. **Reset**: Once verified, the user enters a new password. The server hashes it using bcrypt, updates their database record, and deletes the temporary OTP.

### Q31: Why is using Nodemon highly useful in development, and how is it disabled in production?
**Answer**: Nodemon speeds up development by automatically restarting the Node.js application whenever it detects file changes in the workspace. It is disabled in production by using the standard `node server.js` startup command defined in the `scripts` section of `package.json` instead of the development command `nodemon server.js`.

### Q32: How does the AI Scan JSON payload auto-populate the HTML form?
**Answer**: The frontend sends the image to the AI Scan endpoint via an AJAX request. The server returns the parsed JSON response from Gemini containing the product details. The client-side JavaScript receives this payload and injects the values directly into the corresponding form inputs:
```javascript
document.getElementById('name').value = data.name;
document.getElementById('price').value = data.price;
document.getElementById('category').value = data.category;
```

### Q33: Describe the schema structure of the Feedback model.
**Answer**: The `Feedback` schema tracks user submissions:
* `userId`: Reference to the submitting user's MongoDB ID.
* `userType`: Identifies the submitter as a `'seller'` or a `'customer'`.
* `name` & `email`: Contact details.
* `message`: The feedback content.
* `isResolved`: A boolean flag used by admins to manage resolutions.
* `createdAt`: Submission timestamp.

### Q34: How is dark/light theme state persisted across page reloads?
**Answer**: When a user toggles the theme, the client-side JavaScript sets a `data-theme` attribute on the `<html>` root element and saves the selected state in the browser's `localStorage` (`localStorage.setItem('theme', 'light')`). A script in the `<head>` of all pages reads this value and applies the correct theme immediately upon loading to prevent visual flicker.

### Q35: What is `express-session`, and how does it manage stateful connections?
**Answer**: `express-session` is an Express middleware that manages stateful user sessions. It generates a unique session ID for each client, stores it in a secure cookie sent to the browser, and keeps the associated session data on the server, allowing us to persist user data across requests.

### Q36: What happens when a customer enters an invite code to join a shop?
**Answer**: The system looks up the invite code in MongoDB. If found, it pushes the merchant's ID into the customer's `joinedShops` array. This grants the customer access to that specific shopkeeper's storefront, allowing them to browse products and place orders.

### Q37: Trace what happens behind the scenes step-by-step when an order is placed.
**Answer**:
1. **Verification**: The system checks MongoDB to confirm the items exist and have sufficient stock at that moment.
2. **Discount Calculation**: Validates the customer's discount code (e.g. `EASY50`, `EASY10`, `WELCOME`), calculates savings, and adjusts the final total.
3. **Order Creation**: Saves a new order document in MongoDB with a `'pending'` status, capturing the items, total, discount code, and discount amount.
4. **Cart Clearance**: Deletes the customer's checkout items from MongoDB's `Cart` collection.
5. **Socket.io Broadcast**: Emits a real-time `newOrder` event to the merchant's room to trigger an interactive sound notification and update their order count.
6. **Confirmation Email**: Sends an automated order receipt email to the customer using Nodemailer.
*(Note: Stock deduction and PostgreSQL analytics logging are delayed and executed only when the merchant accepts/confirms the order!)*

### Q38: What does the `logSale()` helper function do in EasyShop?
**Answer**: The `logSale()` helper acts as a bridge between our databases. When an order is placed, `logSale()` is called for each item. It uses the Prisma Client to write transactional records (item name, price, quantity, total price, and merchant ID) into our PostgreSQL database's `SalesLog` table, ensuring accurate, structured data logs for administrative reporting.

### Q39: How does the administrative block/unblock mechanism work?
**Answer**: The admin panel features quick actions to suspend users. When an admin clicks block, a POST request updates the user's `isBlocked` flag in MongoDB to `true`. When a blocked user tries to log in, the authentication service flags the suspended state and blocks entry with the message: *"Account blocked. Contact admin."*

### Q40: What is the main operational difference between Multer and Cloudinary?
**Answer**:
* **Multer**: A Node.js middleware that parses incoming file uploads and saves them directly to the local server's hard disk.
* **Cloudinary**: A cloud-based media management service. Files are uploaded to Cloudinary's cloud storage network and delivered to clients via their high-speed Content Delivery Network (CDN), offloading storage requirements from the application server.

### Q41: How does the customer cancellation request system work, and how is it secured?
**Answer**: Customers can initiate cancellation from their live order tracking page if the status is not already `delivered` or `cancelled`. The customer submits a cancellation request along with a mandatory note explaining the reason. When processed:
1. The order status updates instantly to `cancelled` and the reason is saved in the database under `cancelReason`.
2. The stock is automatically restored to the inventory (if the order had already been confirmed by the merchant and deducted).
3. Socket.io emits a real-time status update to sync the UI, and an email notification is dispatched to the merchant detailing the cancellation and reason.

### Q42: What discount codes does EasyShop support, and where is coupon validation handled?
**Answer**: EasyShop supports three high-fidelity discount codes:
1. `EASY50`: Flat ₹50 off.
2. `EASY10`: 10% off.
3. `WELCOME`: 20% off.
Coupon validation is handled **both client-side and server-side**. The client-side JavaScript handles real-time visual feedback and calculations on the Cart page before submission, while the server-side controller performs bulletproof validation during the order placement pipeline to prevent tampering or illegitimate negative-value checkout payloads.

---
*End of Report. Prepared for college semester-4 final evaluation.*
