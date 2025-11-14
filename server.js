const express = require('express');
const { connectToDatabase } = require('./config/database');
const swaggerUi = require('swagger-ui-express');
const fs = require('fs');
const path = require('path');
require('dotenv').config();
const cors = require('cors');

const app = express();
const port = process.env.PORT || 3001;

// Middleware
app.use(express.json());
app.use(cors()); // CORS middleware

// Routes
const contactsRouter = require('./routes/contacts');
app.use('/contacts', contactsRouter);

// Load Swagger documentation
let swaggerDocument = null;
try {
  const swaggerPath = path.join(__dirname, 'swagger.json');
  if (fs.existsSync(swaggerPath)) {
    swaggerDocument = require(swaggerPath);
    console.log('✅ Swagger documentation loaded successfully');
  } else {
    console.log('⚠️ swagger.json not found. Run "npm run swagger" to generate it.');
  }
} catch (error) {
  console.log('❌ Error loading swagger.json:', error.message);
}

// Async function to initialize database and start server
async function startServer() {
  try {
    console.log('🔄 Connecting to database...');
    await connectToDatabase();
    console.log('✅ Database connected successfully');

    // Swagger UI
    if (swaggerDocument) {
      app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument, {
        explorer: true,
        customCss: '.swagger-ui .topbar { display: none }',
        customSiteTitle: "Contacts API Documentation"
      }));
      console.log('📖 Swagger UI available at /api-docs');
    } else {
      app.use('/api-docs', swaggerUi.serve, swaggerUi.setup({}));
      app.get('/api-docs', (req, res) => {
        res.status(503).json({
          error: 'Swagger documentation not available',
          message: 'Run "npm run swagger" to generate API documentation'
        });
      });
    }

    // Root route
    app.get('/', (req, res) => {
      res.json({
        message: '🏠 Contacts API - Welcome!',
        version: '1.0.0',
        endpoints: {
          contacts: {
            getAll: 'GET /contacts',
            getOne: 'GET /contacts/:id',
            create: 'POST /contacts',
            update: 'PUT /contacts/:id',
            delete: 'DELETE /contacts/:id'
          },
          documentation: 'GET /api-docs',
          health: 'GET /health'
        },
        timestamp: new Date().toISOString()
      });
    });

    // 404 handler
    app.use('*', (req, res) => {
      res.status(404).json({
        error: 'Route not found',
        message: `The route ${req.originalUrl} does not exist`,
        timestamp: new Date().toISOString()
      });
    });

    // Global error handler
    app.use((error, req, res, next) => {
      console.error('🚨 Global error handler:', error);
      if (error.code === 11000) {
        return res.status(409).json({ error: 'Duplicate entry', details: error.keyValue });
      }
      if (error.name === 'ValidationError') {
        return res.status(400).json({
          error: 'Validation failed',
          message: Object.values(error.errors).map(e => e.message).join(', ')
        });
      }
      res.status(500).json({
        error: 'Internal server error',
        message: process.env.NODE_ENV === 'production' ? 'Something went wrong!' : error.message,
        ...(process.env.NODE_ENV !== 'production' && { stack: error.stack })
      });
    });

    // Start server
    app.listen(port, () => {
      console.log('\n🚀 Server started!');
      console.log(`📍 Local: http://localhost:${port}`);
      if (process.env.RENDER_URL) {
        console.log(`🌐 Production: ${process.env.RENDER_URL}`);
      }
    });

  } catch (error) {
    console.error('❌ Failed to start server:', error);
    if (error.name === 'MongoServerSelectionError') {
      console.log('Check MongoDB Atlas connection, network, and IP whitelist.');
    }
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGINT', () => process.exit(0));
process.on('SIGTERM', () => process.exit(0));
process.on('uncaughtException', (error) => { console.error(error); process.exit(1); });
process.on('unhandledRejection', (reason) => { console.error(reason); process.exit(1); });

// Start the server
startServer();