# Forever | MERN clothing store
 


## Try it first (Windows, macOS or Linux)

Install Node.js 24 with npm. Open the extracted store folder in VS Code. Use the integrated terminal and run one line at a time.

    cd frontend
    npm ci
    npm run build
    cd ../Backend
    npm ci
    npm run demo

Open http://127.0.0.1:5000 in your browser. No .env is needed here. Stop with Ctrl+C. Local demo records reset after a restart. Uploaded images are files on disk. Use fictional details only.

1. Open a product, choose M, add to bag, then add the same product in L. Open the bag.
2. Choose Sign in to checkout, create an account and continue from the bag. Enter a 10-digit phone and a 6-digit Indian PIN. Place a COD order. The user icon opens order history.
3. Sign out. Sign in as admin@example.test with DemoOnly123 (temporary demo only). Admin > Orders lets you mark the order packed, shipped and delivered. Mark delivered only after collecting cash. You can cancel an unpaid confirmed COD order before packing.
4. Admin > Add product accepts a local JPEG, PNG or WebP up to 2 MB. Editing replaces the photo if provided. Removal hides the listing and keeps old orders.

## Persistent MongoDB setup

Use a new database first. Back up before importing existing data. Checkout requires transactions, so use a MongoDB Atlas replica set or a local replica set. A standalone mongod is insufficient. Copy Backend/.env.example to Backend/.env (PowerShell: Copy-Item .env.example .env from Backend). Set MONGO_URI and generate a NEW secret for JWT_SECRET:

    node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"

Never reuse the old public signing key. Rotate it in every deployed environment. The new cookie sessions require users to sign in again. Never commit .env. In Backend run:

    npm run seed
    npm start

Seed inserts sample products only into an empty collection and adds active=true and stock=20 to legacy products missing these fields. Confirm counts, INR prices and available sizes before use. Stock is shared across sizes per product. Existing accounts must use lowercase email addresses. If the previous app used mixed-case emails, review duplicates and normalize them before migration.

To make an admin, first register your own account through the site. Put that email in ADMIN_EMAIL, then run npm run admin in Backend. The API checks the database role on each request. Sign in again to update the navigation.

For development run npm run dev in frontend with the API listening on port 5000. Visit http://localhost:5173. Vite proxies /api and /uploads. Use one hostname consistently. For the built app the Express server serves the UI and API together. Set CLIENT_URL to the exact site origin without trailing slash, and NODE_ENV=production only with HTTPS. Use a persistent Backend/uploads volume. The login limiter is in-process. Configure your reverse proxy and shared rate limiting before scaling.

## Razorpay TEST mode only

Use persistent MongoDB, not demo mode. The backend uses built-in fetch. No live keys are accepted.

1. Create test keys in the Razorpay dashboard. Set RAZORPAY_KEY_ID (rzp_test_...) and RAZORPAY_KEY_SECRET in Backend/.env. Set auto-capture in the gateway.
2. Set up a test payment.captured webhook to your reachable HTTPS /api/payment/webhook endpoint. Use a separate random RAZORPAY_WEBHOOK_SECRET matching the dashboard. Localhost is unreachable to the provider. Use an HTTPS test deployment for webhook validation.
3. Restart the API. Checkout > Razorpay > Continue to payment opens hosted test checkout. Never put the secret in Vite or use real card details in demos. The amount is derived from MongoDB in INR and converted to paise by the server.
4. Dismissing payment keeps the order in My orders. Check status before paying again. Payment verification requires a signature and captured payment with matching gateway order ID, currency and amount. A signed webhook can independently confirm capture after a browser closes. The checkout reference guards retries and the database enforces uniqueness.
5. Unpaid online orders reserve inventory for 30 minutes. A once-per-minute cleanup on the running server releases overdue reservations. A late capture is flagged Refund required, not shipped. Reconcile and refund manually in the provider dashboard. Automated refunds, returns, disputes, tax invoices and real-money acceptance are outside this test project.

Verify in test mode before any deployment. See https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/ and https://razorpay.com/docs/webhooks/validate-test/

## Code tour

- frontend/src/App.jsx defines routes. context/CartContext.jsx manages sessions and carts. Guest bags use localStorage, signed-in bags use the database. pages/Collection.jsx requests paginated results. pages/ProductDetails.jsx loads a single product. utils/api.js centralizes Axios.
- Backend/app.js registers middleware and routes. controllers/cart.js loads trusted prices. controllers/orders.js saves snapshots, updates inventory and clears the cart inside a transaction. controllers/payment.js integrates Razorpay. config/db.js separates demo records and MongoDB.
- Optional Redis: set REDIS_URL to an Upstash-compatible Redis REST HTTPS endpoint and REDIS_TOKEN to its token. Only product detail reads are cached (30 seconds). Checkout bypasses cache. Leave empty for normal use.
- Update the original sample contact email and shipping copy before public use. Shipping is free. No phone verification, password reset or email delivery service is configured.

## Checks

Backend: npm test (Node test runner, port 5097). Frontend: npm run lint and npm run build. GitHub Actions runs both. Tests use temporary records and mock provider responses. They do not prove a live MongoDB transaction or actual provider payment. Also test a real replica set, concurrent last-item orders, rejected and successful test transactions, delayed webhooks, mobile browser layout and upload storage in your own environment before using this outside a demo.

## Updating GitHub

Keep your .git folder and local secrets safe. Work on a new branch, replace the old Backend and frontend source directories with these clean versions, and copy the root config files including .gitignore. Do not merge old unused pages back in. If dependencies were already tracked, run git rm -r --cached --ignore-unmatch Backend/node_modules frontend/node_modules. Review git status and staged changes, especially for secrets, before committing.
Footer: replace the sample phone, email and service terms before launch. Newsletter signup saves addresses in the subscribers collection. Demo subscriptions reset on restart. No campaign emails or discounts are issued.
