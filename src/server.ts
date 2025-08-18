import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import { MongoClient, Db } from 'mongodb';
import { createServer } from 'http';
import { Server } from 'socket.io';

import { buildCRM } from '../src/crm-builder-lib';
import { initChain } from '../src/js-dao-chain';
import { initVisualizer } from '../src/dao-viz-three';
import { RulesEngineManager } from '../src/dao-rules-engine';

import authRoutes from './routes/auth';
import shopRoutes from './routes/shops';
import meetingRoutes from './routes/meetings';
import salesRoutes from './routes/sales';
import requestRoutes from './routes/requests';
import analyticsRoutes from './routes/analytics';

const app = express();
const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: {
    origin: process.env.NODE_ENV === 'production' ? false : ['http://localhost:5173'],
    methods: ['GET', 'POST'],
  },
});

const PORT = process.env.PORT || 3001;
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/website-sales-crm';

let db: Db;

async function connectToDatabase() {
  try {
    const client = new MongoClient(MONGODB_URI);
    await client.connect();
    db = client.db();
    console.log('Connected to MongoDB');
    
    await setupCollections();
  } catch (error) {
    console.error('Failed to connect to MongoDB:', error);
    process.exit(1);
  }
}

async function setupCollections() {
  const collections = ['users', 'shops', 'meetings', 'sales_orders', 'requests', 'territories'];
  
  for (const collectionName of collections) {
    const exists = await db.listCollections({ name: collectionName }).hasNext();
    if (!exists) {
      await db.createCollection(collectionName);
    }
  }

  const users = db.collection('users');
  const existingAdmin = await users.findOne({ email: 'admin@websalescrm.com' });
  
  if (!existingAdmin) {
    await users.insertOne({
      email: 'admin@websalescrm.com',
      name: 'Admin User',
      role: 'admin',
      permissions: ['all'],
      password: '$2a$10$rQZ8Z1nZ8Z1nZ8Z1nZ8Z1u',
      createdAt: new Date(),
      active: true,
    });
  }
}

async function initializeDAO() {
  try {
    const orgData = {
      orgName: 'Website Sales CRM',
      requirements: {
        userManagement: true,
        clientTracking: true,
        salesAnalytics: true,
        territoryManagement: true,
      },
    };

    const chain = await initChain({
      sector: 'business',
      nodeId: 'crm-main-node',
      consensusType: 'poa'
    });

    const salesRules = [
      await RulesEngineManager.createBusinessRule({
        id: 'follow_up_reminder',
        name: 'Follow-up Reminder',
        description: 'Send reminder for follow-up meetings',
        condition: 'meeting.status === "completed" && !nextMeeting && daysSince(meeting.date) >= 7',
        action: 'sendFollowUpReminder(meeting.salespersonId, meeting.shopId)',
        priority: 2,
      }),
      await RulesEngineManager.createBusinessRule({
        id: 'hot_lead_alert',
        name: 'Hot Lead Alert',
        description: 'Alert manager for high-value prospects',
        condition: 'shop.potentialValue > 10000 && shop.status === "interested"',
        action: 'sendHotLeadAlert(shop.assignedSalesperson, shop.id)',
        priority: 1,
      }),
    ];

    const crmApp = await buildCRM(orgData, 'business', chain, null, salesRules);
    
    console.log('DAO-enabled CRM initialized:', crmApp.id);
    
    return { crmApp, chain, salesRules };
  } catch (error) {
    console.error('Failed to initialize DAO:', error);
    return null;
  }
}

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'client')));

app.use((req, res, next) => {
  req.db = db;
  req.io = io;
  next();
});

app.use('/api/auth', authRoutes);
app.use('/api/shops', shopRoutes);
app.use('/api/meetings', meetingRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/analytics', analyticsRoutes);

app.get('/api/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'client', 'index.html'));
});

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);
  
  socket.on('join-territory', (territoryId) => {
    socket.join(territoryId);
  });
  
  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

async function startServer() {
  await connectToDatabase();
  await initializeDAO();
  
  httpServer.listen(PORT, () => {
    console.log(`Website Sales CRM running on port ${PORT}`);
  });
}

declare global {
  namespace Express {
    interface Request {
      db: Db;
      io: Server;
      user?: any;
    }
  }
}

startServer().catch(console.error);