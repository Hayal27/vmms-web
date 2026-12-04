
const express = require("express");
const cors = require("cors");
const session = require("express-session");
const cookieParser = require("cookie-parser");
const fs = require("fs");
const path = require("path");
const helmet = require("helmet");
require('dotenv').config();
const localEnvPath = path.resolve(__dirname, '.env.local');
if (fs.existsSync(localEnvPath)) {
  require('dotenv').config({ path: localEnvPath, override: true });
}

const userRoutes = require("./routes/userRoutes.js");
const employeeRoutes = require("./routes/employeeRoutes.js");
const menuPermissionRoutes = require("./routes/menuPermissions.js");
const menuRoutes = require("./routes/menuRoutes.js");
const systemConfigRoutes = require("./routes/systemConfigRoutes.js");
const tenantRoutes = require("./routes/tenantRoutes.js");
const tenantUsersRoutes = require("./routes/tenantUsersRoutes.js");
const materialRoutes = require("./routes/materialRoutes.js");
const materialTenantRoutes = require("./routes/materialTenantRoutes.js");
const gustMaterialRoutes = require("./routes/gustMaterialRoutes.js");
const approvalRoutes = require("./routes/approvalRoutes.js");
const configRoutes = require("./routes/configRoutes.js");
const dynamicConfigRoutes = require("./routes/dynamicConfigRoutes.js");
const visitorRoutes = require("./routes/visitorRoutes.js");
const notificationRoutes = require("./routes/notificationRoutes.js");
const gatePassRoutes = require("./routes/gatePassRoutes.js");
const zoneRoutes = require("./routes/zoneRoutes.js");
const publicAuthRoutes = require("./routes/publicAuthRoutes.js");
const publicRequestRoutes = require("./routes/publicRequestRoutes.js");

const authMiddleware = require("./middleware/authMiddleware.js");
const loggingMiddleware = require("./middleware/loggingMiddleware.js");

const AppConfig = require('./config/appConfig');

const app = express();
const PORT = AppConfig.server.port;

// Security Middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdn.jsdelivr.net"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "https://cdn.jsdelivr.net"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
      imgSrc: ["'self'", "data:", "https:", "blob:"],
      connectSrc: ["'self'", "ws:", "wss:"]
    }
  }
}));

const corsOptions = {
  origin: function (origin, callback) {
    const allowedOrigins = [
      AppConfig.server.frontendUrl,
      process.env.PUBLIC_PORTAL_URL || 'http://localhost:5174',
      'http://localhost:5173',
      'http://127.0.0.1:5173',
      'http://localhost:5174',
      'http://127.0.0.1:5174',
      'http://0.0.0.0:5173',
      'http://0.0.0.0:5174'
    ];

    // In production, be strict about origins
    if (AppConfig.isProduction()) {
      if (!origin || !allowedOrigins.includes(origin)) {
        return callback(new Error('Not allowed by CORS'));
      }
    }

    // In development, allow configured origins
    if (AppConfig.isDevelopment()) {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
    }

    callback(null, true);
  },
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Requested-With",
    "Accept",
    "X-CSRF-Token",
    "X-Tenant-ID",
    "X-Idempotency-Key"
  ],
  credentials: true,
  optionsSuccessStatus: 200,
  maxAge: 86400 // 24 hours
};
app.use(cors(corsOptions));

// Session Configuration
app.use(session({
  secret: process.env.SESSION_SECRET || "vmms-secure-session-key-2024",
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 3600000 // 1 hour
  }
}));

const AuthController = require('./controllers/AuthController');

// Body Parser Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser()); // Enable cookie parsing for JWT tokens

// Static Files Middleware
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
app.use('/public', express.static(path.join(__dirname, 'public')));

// Logging Middleware
app.use(loggingMiddleware);

// API Routes
app.use("/api/users", userRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/menu-permissions", menuPermissionRoutes);
app.use("/api/menu", menuRoutes);
app.use("/api/config", systemConfigRoutes);
app.use("/api/tenants", tenantRoutes);
app.use("/api/tenants", require('./routes/tenantAdminRoutes')); // Tenant administration routes
app.use("/api/tenant-users", tenantUsersRoutes); // Centralized tenant users
app.use("/api/materials", materialRoutes);
app.use("/api/materials-tenant", materialTenantRoutes);
app.use("/api/materials/gust", gustMaterialRoutes);
app.use("/api/approvals", approvalRoutes);
app.use("/api/system", configRoutes);
app.use("/api/dynamic-config", dynamicConfigRoutes);
app.use("/api/visitors", visitorRoutes);
app.use("/api/public/auth", publicAuthRoutes);
app.use("/api/public/requests", publicRequestRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/gate-pass", gatePassRoutes);
app.use("/api/zones", zoneRoutes);

// Direct API Routes (for frontend compatibility)
app.use("/api", userRoutes); // This allows /api/userrole/1 and /api/profile/1
app.use("/api", employeeRoutes); // This allows /api/employee-statistics, /api/recent-activities, /api/employees

app.get("/health", (req, res) => {
  res.json({
    status: "OK",
    timestamp: new Date().toISOString(),
    version: "3.0.0",
    environment: process.env.NODE_ENV || "development",
    organization: "Ethiopian IT Park Corporation"
  });
});

// Authentication Routes with Rate Limiting
app.post("/api/auth/login", authMiddleware.loginRateLimit, (req, res) => AuthController.login(req, res));
app.post("/api/auth/logout/:user_id", authMiddleware.verifyToken, (req, res) => AuthController.logout(req, res));
app.post("/api/auth/forgot-password", (req, res) => AuthController.forgotPassword(req, res));
app.post("/api/auth/verify-otp", (req, res) => AuthController.verifyOTP(req, res));
app.post("/api/auth/reset-password", (req, res) => AuthController.resetPassword(req, res));
app.post("/api/auth/change-password", authMiddleware.verifyToken, (req, res) => AuthController.changePassword(req, res));

app.post("/login", authMiddleware.loginRateLimit, (req, res) => AuthController.login(req, res)); // Legacy route
app.put("/logout/:user_id", authMiddleware.verifyToken, (req, res) => AuthController.logout(req, res)); // Legacy route

// Global Error Handling Middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).send({ message: "Something went wrong!", error: err.message });
});

// Start Server and Listen on All Network Interfaces
app.listen(PORT, AppConfig.server.host, async () => {
  console.log(`🚀 VMMS Server running on http://${AppConfig.server.host}:${PORT}`);
  console.log(`📊 Environment: ${AppConfig.server.environment}`);
  console.log(`🏢 Organization: ${AppConfig.organization.name}`);
  
  try {
    const migrateZones = require('./scripts/migrate_zones');
    await migrateZones();
  } catch(e) {
    console.error("Migration script failed to run", e);
  }

  try {
    const createAttachmentsTable = require('./create_attachments_table');
    await createAttachmentsTable();
  } catch(e) {
    console.error("Failed to run createAttachmentsTable", e);
  }

  try {
    const migratePublicVisitorsLms = require('./scripts/migrate_public_visitors_lms');
    await migratePublicVisitorsLms();
  } catch(e) {
    console.error("Failed to run migratePublicVisitorsLms", e);
  }

  try {
    const migrateVisitorGatePassDetails = require('./scripts/migrate_visitor_gate_pass_details');
    await migrateVisitorGatePassDetails();
  } catch(e) {
    console.error("Failed to run migrateVisitorGatePassDetails", e);
  }
});
