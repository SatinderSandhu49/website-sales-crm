import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import path from 'path';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { fileURLToPath } from 'url';
import { JsonStore } from './db/jsonStore.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'demo-secret-key';

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'client')));

// Middleware to add db to request
app.use((req: any, res, next) => {
  req.db = JsonStore;
  next();
});

// Auth middleware
const authenticateToken = async (req: any, res: any, next: any) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    const user = await JsonStore.findOne('users', { _id: decoded.userId });
    
    if (!user || !user.active) {
      return res.status(403).json({ error: 'Invalid or inactive user' });
    }

    req.user = {
      id: user._id,
      email: user.email,
      role: user.role,
      permissions: user.permissions || [],
    };
    
    next();
  } catch (error) {
    return res.status(403).json({ error: 'Invalid token' });
  }
};

// Initialize with demo data
async function initializeData() {
  const existingAdmin = await JsonStore.findOne('users', { email: 'admin@websalescrm.com' });
  
  if (!existingAdmin) {
    const hashedPassword = await bcrypt.hash('admin123', 10);
    await JsonStore.insert('users', {
      email: 'admin@websalescrm.com',
      name: 'Demo Admin',
      role: 'admin',
      permissions: ['all'],
      password: hashedPassword,
      active: true,
    });

    // Add some demo shops
    const demoShops = [
      {
        name: 'Coffee Corner',
        address: '123 Main St, Anytown',
        coordinates: { lat: 40.7128, lng: -74.0060 },
        contactPerson: 'John Smith',
        contactEmail: 'john@coffeecorner.com',
        contactPhone: '555-0123',
        businessType: 'restaurant',
        potentialValue: 2500,
        status: 'prospect',
        assignedSalesperson: '',
        notes: 'Local coffee shop looking for online ordering system',
      },
      {
        name: 'Tech Repair Shop',
        address: '456 Oak Ave, Somewhere',
        coordinates: { lat: 40.7589, lng: -73.9851 },
        contactPerson: 'Sarah Johnson',
        contactEmail: 'sarah@techrepair.com',
        contactPhone: '555-0456',
        businessType: 'service',
        potentialValue: 5000,
        status: 'interested',
        assignedSalesperson: '',
        notes: 'Wants a professional website with appointment booking',
      }
    ];

    for (const shop of demoShops) {
      await JsonStore.insert('shops', shop);
    }

    console.log('Demo data initialized');
  }
}

// Auth routes
app.post('/api/auth/register', async (req, res) => {
  try {
    const { email, password, name, phone } = req.body;

    if (!email || !password || !name) {
      return res.status(400).json({ error: 'Email, password, and name are required' });
    }

    const existingUser = await JsonStore.findOne('users', { email });
    if (existingUser) {
      return res.status(400).json({ error: 'User already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    
    const user = await JsonStore.insert('users', {
      email,
      password: hashedPassword,
      name,
      phone: phone || '',
      role: 'salesperson',
      permissions: ['read_shops', 'write_shops', 'read_meetings', 'write_meetings', 'read_sales', 'write_sales'],
      active: true,
    });

    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '24h' });

    res.status(201).json({
      message: 'User registered successfully',
      token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const user = await JsonStore.findOne('users', { email });
    if (!user) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    if (!user.active) {
      return res.status(401).json({ error: 'Account is disabled' });
    }

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const token = jwt.sign({ userId: user._id }, JWT_SECRET, { expiresIn: '24h' });

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
        permissions: user.permissions,
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/auth/me', authenticateToken, async (req: any, res) => {
  try {
    const user = await JsonStore.findOne('users', { _id: req.user.id });

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    delete user.password;
    res.json({ user });
  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Shops routes
app.get('/api/shops', authenticateToken, async (req: any, res) => {
  try {
    const shops = await JsonStore.find('shops');
    res.json({ shops });
  } catch (error) {
    console.error('Get shops error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/shops', authenticateToken, async (req: any, res) => {
  try {
    const shopData = {
      ...req.body,
      assignedSalesperson: req.user.id,
      status: 'prospect',
    };

    const shop = await JsonStore.insert('shops', shopData);
    res.status(201).json({ message: 'Shop created successfully', shop });
  } catch (error) {
    console.error('Create shop error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Meetings routes
app.get('/api/meetings', authenticateToken, async (req: any, res) => {
  try {
    const meetings = await JsonStore.find('meetings');
    const shops = await JsonStore.find('shops');
    
    const enrichedMeetings = meetings.map(meeting => {
      const shop = shops.find(s => s._id === meeting.shopId);
      return { ...meeting, shop };
    });

    res.json({ meetings: enrichedMeetings });
  } catch (error) {
    console.error('Get meetings error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/meetings', authenticateToken, async (req: any, res) => {
  try {
    const meetingData = {
      ...req.body,
      salespersonId: req.user.id,
      status: 'scheduled',
      scheduledDate: new Date(req.body.scheduledDate),
    };

    const meeting = await JsonStore.insert('meetings', meetingData);
    res.status(201).json({ message: 'Meeting scheduled successfully', meeting });
  } catch (error) {
    console.error('Create meeting error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Sales routes
app.get('/api/sales', authenticateToken, async (req: any, res) => {
  try {
    const salesOrders = await JsonStore.find('sales_orders');
    const shops = await JsonStore.find('shops');
    
    const enrichedOrders = salesOrders.map(order => {
      const shop = shops.find(s => s._id === order.shopId);
      return { ...order, shop };
    });

    res.json({ salesOrders: enrichedOrders });
  } catch (error) {
    console.error('Get sales error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/sales/services', (req, res) => {
  const services = [
    { id: 'basic-website', name: 'Basic Website', description: 'Simple 5-page website', price: 1500, category: 'website' },
    { id: 'ecommerce-website', name: 'E-commerce Website', description: 'Full online store', price: 3500, category: 'website' },
    { id: 'hosting-basic', name: 'Basic Hosting', description: 'Shared hosting package', price: 120, category: 'hosting' },
    { id: 'maintenance', name: 'Website Maintenance', description: 'Monthly maintenance package', price: 150, category: 'maintenance' },
  ];
  res.json({ services });
});

// Requests routes
app.get('/api/requests', authenticateToken, async (req: any, res) => {
  try {
    const requests = await JsonStore.find('requests');
    const shops = await JsonStore.find('shops');
    
    const enrichedRequests = requests.map(request => {
      const shop = shops.find(s => s._id === request.shopId);
      return { ...request, shop };
    });

    res.json({ requests: enrichedRequests });
  } catch (error) {
    console.error('Get requests error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Analytics routes
app.get('/api/analytics/dashboard', authenticateToken, async (req: any, res) => {
  try {
    const shops = await JsonStore.find('shops');
    const meetings = await JsonStore.find('meetings');
    const salesOrders = await JsonStore.find('sales_orders');
    const requests = await JsonStore.find('requests');

    const summary = {
      totalShops: shops.length,
      activeShops: shops.filter(s => ['interested', 'client'].includes(s.status)).length,
      totalMeetings: meetings.length,
      upcomingMeetings: meetings.filter(m => new Date(m.scheduledDate) > new Date() && m.status === 'scheduled').length,
      activeSalesOrders: salesOrders.filter(o => ['sent', 'accepted'].includes(o.status)).length,
      activeRequests: requests.filter(r => ['open', 'in-progress'].includes(r.status)).length,
      totalRevenue: salesOrders.filter(o => o.status === 'accepted').reduce((sum, o) => sum + (o.totalValue || 0), 0),
    };

    res.json({ summary });
  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

// Serve React app
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'client', 'index.html'));
});

async function startServer() {
  await initializeData();
  
  app.listen(PORT, () => {
    console.log('🚀 Website Sales CRM running successfully!');
    console.log(`📊 Backend API: http://localhost:${PORT}`);
    console.log(`🌐 Frontend will be available at: http://localhost:5173 (after npm run dev)`);
    console.log('');
    console.log('📋 Demo Login Credentials:');
    console.log('   Email: admin@websalescrm.com');
    console.log('   Password: admin123');
    console.log('');
    console.log('✅ Ready to accept connections!');
  });
}

startServer().catch(console.error);