const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const fs = require('fs').promises;

class JsonStore {
  static getDbDir() {
    return path.join(process.cwd(), 'data');
  }

  static async ensureDir() {
    try {
      await fs.access(this.getDbDir());
    } catch {
      await fs.mkdir(this.getDbDir(), { recursive: true });
    }
  }

  static getFilePath(collection) {
    return path.join(this.getDbDir(), `${collection}.json`);
  }

  static async read(collection) {
    await this.ensureDir();
    try {
      const data = await fs.readFile(this.getFilePath(collection), 'utf-8');
      return JSON.parse(data);
    } catch {
      return [];
    }
  }

  static async write(collection, data) {
    await this.ensureDir();
    await fs.writeFile(this.getFilePath(collection), JSON.stringify(data, null, 2));
  }

  static async insert(collection, item) {
    const data = await this.read(collection);
    const newItem = { ...item, _id: Date.now().toString(), createdAt: new Date() };
    data.push(newItem);
    await this.write(collection, data);
    return newItem;
  }

  static async find(collection, filter = {}) {
    const data = await this.read(collection);
    if (Object.keys(filter).length === 0) return data;
    
    return data.filter(item => {
      return Object.keys(filter).every(key => {
        if (key === '_id') return item._id === filter._id;
        return item[key] === filter[key];
      });
    });
  }

  static async findOne(collection, filter) {
    const results = await this.find(collection, filter);
    return results[0] || null;
  }

  static async update(collection, filter, update) {
    const data = await this.read(collection);
    const index = data.findIndex(item => {
      return Object.keys(filter).every(key => item[key] === filter[key]);
    });
    
    if (index !== -1) {
      const updateData = update.$set || update;
      data[index] = { ...data[index], ...updateData, updatedAt: new Date() };
      await this.write(collection, data);
    }
  }

  static async delete(collection, filter) {
    const data = await this.read(collection);
    const filtered = data.filter(item => {
      return !Object.keys(filter).every(key => item[key] === filter[key]);
    });
    await this.write(collection, filtered);
  }
}

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'demo-secret-key';

app.use(helmet());
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, '..', 'dist')));

// Auth middleware
const authenticateToken = async (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({ error: 'Access token required' });
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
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

    console.log('✅ Demo data initialized');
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

app.get('/api/auth/me', authenticateToken, async (req, res) => {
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
app.get('/api/shops', authenticateToken, async (req, res) => {
  try {
    const shops = await JsonStore.find('shops');
    res.json({ shops });
  } catch (error) {
    console.error('Get shops error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/shops/:id', authenticateToken, async (req, res) => {
  try {
    const shop = await JsonStore.findOne('shops', { _id: req.params.id });
    
    if (!shop) {
      return res.status(404).json({ error: 'Shop not found' });
    }

    const meetings = await JsonStore.find('meetings', { shopId: req.params.id });
    const salesOrders = await JsonStore.find('sales_orders', { shopId: req.params.id });

    res.json({ shop, meetings, salesOrders });
  } catch (error) {
    console.error('Get shop error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.put('/api/shops/:id', authenticateToken, async (req, res) => {
  try {
    const shopId = req.params.id;
    const updates = req.body;

    const existingShop = await JsonStore.findOne('shops', { _id: shopId });
    if (!existingShop) {
      return res.status(404).json({ error: 'Shop not found' });
    }

    delete updates._id;
    updates.updatedAt = new Date();

    await JsonStore.update('shops', { _id: shopId }, updates);

    res.json({ message: 'Shop updated successfully' });
  } catch (error) {
    console.error('Update shop error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/shops', authenticateToken, async (req, res) => {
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
app.get('/api/meetings', authenticateToken, async (req, res) => {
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

app.get('/api/meetings/:id', authenticateToken, async (req, res) => {
  try {
    const meeting = await JsonStore.findOne('meetings', { _id: req.params.id });
    
    if (!meeting) {
      return res.status(404).json({ error: 'Meeting not found' });
    }

    const shop = await JsonStore.findOne('shops', { _id: meeting.shopId });

    res.json({ meeting: { ...meeting, shop } });
  } catch (error) {
    console.error('Get meeting error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.put('/api/meetings/:id', authenticateToken, async (req, res) => {
  try {
    const meetingId = req.params.id;
    const updates = req.body;

    const existingMeeting = await JsonStore.findOne('meetings', { _id: meetingId });
    if (!existingMeeting) {
      return res.status(404).json({ error: 'Meeting not found' });
    }

    delete updates._id;
    updates.updatedAt = new Date();

    if (updates.scheduledDate) {
      updates.scheduledDate = new Date(updates.scheduledDate);
    }

    await JsonStore.update('meetings', { _id: meetingId }, updates);

    res.json({ message: 'Meeting updated successfully' });
  } catch (error) {
    console.error('Update meeting error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/meetings/:id/complete', authenticateToken, async (req, res) => {
  try {
    const meetingId = req.params.id;
    const { outcome, notes, nextActions } = req.body;

    const existingMeeting = await JsonStore.findOne('meetings', { _id: meetingId });
    if (!existingMeeting) {
      return res.status(404).json({ error: 'Meeting not found' });
    }

    const updates = {
      status: 'completed',
      outcome: outcome || '',
      notes: (existingMeeting.notes || '') + (notes ? `\n\nCompleted: ${notes}` : ''),
      nextActions: nextActions || [],
      updatedAt: new Date(),
    };

    await JsonStore.update('meetings', { _id: meetingId }, updates);

    if (outcome === 'interested' || outcome === 'demo_requested') {
      await JsonStore.update('shops', { _id: existingMeeting.shopId }, { status: 'interested', updatedAt: new Date() });
    }

    res.json({ message: 'Meeting marked as completed' });
  } catch (error) {
    console.error('Complete meeting error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/meetings', authenticateToken, async (req, res) => {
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
app.get('/api/sales', authenticateToken, async (req, res) => {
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

app.get('/api/sales/services', authenticateToken, (req, res) => {
  const services = [
    { id: 'basic-website', name: 'Basic Website', description: 'Simple 5-page website', price: 1500, category: 'website' },
    { id: 'ecommerce-website', name: 'E-commerce Website', description: 'Full online store', price: 3500, category: 'website' },
    { id: 'hosting-basic', name: 'Basic Hosting', description: 'Shared hosting package', price: 120, category: 'hosting' },
    { id: 'maintenance', name: 'Website Maintenance', description: 'Monthly maintenance package', price: 150, category: 'maintenance' },
  ];
  res.json({ services });
});

app.get('/api/sales/:id', authenticateToken, async (req, res) => {
  try {
    const salesOrder = await JsonStore.findOne('sales_orders', { _id: req.params.id });
    
    if (!salesOrder) {
      return res.status(404).json({ error: 'Sales order not found' });
    }

    const shop = await JsonStore.findOne('shops', { _id: salesOrder.shopId });

    res.json({ salesOrder: { ...salesOrder, shop } });
  } catch (error) {
    console.error('Get sales order error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/sales', authenticateToken, async (req, res) => {
  try {
    const { shopId, services, validUntil, notes } = req.body;

    if (!shopId || !services || !Array.isArray(services) || services.length === 0) {
      return res.status(400).json({ error: 'Shop ID and services are required' });
    }

    const shop = await JsonStore.findOne('shops', { _id: shopId });
    if (!shop) {
      return res.status(404).json({ error: 'Shop not found' });
    }

    const totalValue = services.reduce((total, service) => {
      return total + (service.price * (service.quantity || 1));
    }, 0);

    const salesOrder = {
      shopId,
      salespersonId: req.user.id,
      services: services.map(service => ({
        ...service,
        quantity: service.quantity || 1,
      })),
      totalValue,
      status: 'draft',
      validUntil: validUntil ? new Date(validUntil) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      notes: notes || '',
    };

    const order = await JsonStore.insert('sales_orders', salesOrder);

    res.status(201).json({ 
      message: 'Sales order created successfully', 
      orderId: order._id,
      salesOrder: order,
    });
  } catch (error) {
    console.error('Create sales order error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/sales/:id/send', authenticateToken, async (req, res) => {
  try {
    const orderId = req.params.id;

    const existingOrder = await JsonStore.findOne('sales_orders', { _id: orderId });
    if (!existingOrder) {
      return res.status(404).json({ error: 'Sales order not found' });
    }

    await JsonStore.update('sales_orders', { _id: orderId }, { status: 'sent', updatedAt: new Date() });

    res.json({ message: 'Sales order sent to client' });
  } catch (error) {
    console.error('Send sales order error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Requests routes
app.get('/api/requests', authenticateToken, async (req, res) => {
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

app.get('/api/requests/active', authenticateToken, async (req, res) => {
  try {
    const requests = await JsonStore.find('requests');
    const activeRequests = requests.filter(r => ['open', 'in-progress', 'waiting'].includes(r.status));
    const shops = await JsonStore.find('shops');
    
    const enrichedRequests = activeRequests.map(request => {
      const shop = shops.find(s => s._id === request.shopId);
      return { ...request, shop };
    });

    res.json({ requests: enrichedRequests });
  } catch (error) {
    console.error('Get active requests error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/requests/:id', authenticateToken, async (req, res) => {
  try {
    const request = await JsonStore.findOne('requests', { _id: req.params.id });
    
    if (!request) {
      return res.status(404).json({ error: 'Request not found' });
    }

    const shop = await JsonStore.findOne('shops', { _id: request.shopId });

    res.json({ request: { ...request, shop } });
  } catch (error) {
    console.error('Get request error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/requests', authenticateToken, async (req, res) => {
  try {
    const { shopId, type, description, priority, dueDate, notes } = req.body;

    if (!shopId || !type || !description) {
      return res.status(400).json({ error: 'Shop ID, type, and description are required' });
    }

    const shop = await JsonStore.findOne('shops', { _id: shopId });
    if (!shop) {
      return res.status(404).json({ error: 'Shop not found' });
    }

    const request = {
      shopId,
      type,
      description,
      priority: priority || 'medium',
      status: 'open',
      dueDate: dueDate ? new Date(dueDate) : null,
      notes: notes || '',
      assignedTo: req.user.id,
    };

    const newRequest = await JsonStore.insert('requests', request);

    res.status(201).json({ 
      message: 'Request created successfully', 
      requestId: newRequest._id,
      request: newRequest,
    });
  } catch (error) {
    console.error('Create request error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/api/requests/:id/close', authenticateToken, async (req, res) => {
  try {
    const requestId = req.params.id;
    const { resolution } = req.body;

    const existingRequest = await JsonStore.findOne('requests', { _id: requestId });
    if (!existingRequest) {
      return res.status(404).json({ error: 'Request not found' });
    }

    const updates = {
      status: 'completed',
      resolution: resolution || 'Completed',
      completedAt: new Date(),
      updatedAt: new Date(),
    };

    await JsonStore.update('requests', { _id: requestId }, updates);

    res.json({ message: 'Request marked as completed' });
  } catch (error) {
    console.error('Close request error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Analytics routes
app.get('/api/analytics/dashboard', authenticateToken, async (req, res) => {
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
  res.sendFile(path.join(__dirname, '..', 'dist', 'index.html'));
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