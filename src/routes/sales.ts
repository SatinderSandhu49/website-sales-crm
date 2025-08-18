import express from 'express';
import { ObjectId } from 'mongodb';
import { authenticateToken, requirePermission } from '../middleware/auth';

const router = express.Router();

router.use(authenticateToken);

const defaultServices = [
  { id: 'basic-website', name: 'Basic Website', description: 'Simple 5-page website', price: 1500, category: 'website' },
  { id: 'ecommerce-website', name: 'E-commerce Website', description: 'Full online store', price: 3500, category: 'website' },
  { id: 'custom-website', name: 'Custom Website', description: 'Fully customized solution', price: 5000, category: 'website' },
  { id: 'hosting-basic', name: 'Basic Hosting', description: 'Shared hosting package', price: 120, category: 'hosting' },
  { id: 'hosting-premium', name: 'Premium Hosting', description: 'VPS hosting package', price: 300, category: 'hosting' },
  { id: 'maintenance', name: 'Website Maintenance', description: 'Monthly maintenance package', price: 150, category: 'maintenance' },
  { id: 'seo-basic', name: 'Basic SEO', description: 'On-page SEO optimization', price: 500, category: 'seo' },
  { id: 'seo-advanced', name: 'Advanced SEO', description: 'Complete SEO campaign', price: 1200, category: 'seo' },
];

router.get('/services', (req, res) => {
  res.json({ services: defaultServices });
});

router.get('/', requirePermission('read_sales'), async (req, res) => {
  try {
    const { shopId, status } = req.query;
    let filter: any = {};

    if (req.user.role === 'salesperson') {
      filter.salespersonId = req.user.id;
    }

    if (shopId) {
      filter.shopId = shopId;
    }

    if (status) {
      filter.status = status;
    }

    const salesOrders = await req.db.collection('sales_orders')
      .find(filter)
      .sort({ createdAt: -1 })
      .toArray();

    const enrichedOrders = await Promise.all(
      salesOrders.map(async (order) => {
        const shop = await req.db.collection('shops').findOne({ _id: new ObjectId(order.shopId) });
        return { ...order, shop };
      })
    );

    res.json({ salesOrders: enrichedOrders });
  } catch (error) {
    console.error('Get sales orders error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', requirePermission('read_sales'), async (req, res) => {
  try {
    const salesOrder = await req.db.collection('sales_orders').findOne({ _id: new ObjectId(req.params.id) });
    
    if (!salesOrder) {
      return res.status(404).json({ error: 'Sales order not found' });
    }

    if (req.user.role === 'salesperson' && salesOrder.salespersonId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const shop = await req.db.collection('shops').findOne({ _id: new ObjectId(salesOrder.shopId) });

    res.json({ salesOrder: { ...salesOrder, shop } });
  } catch (error) {
    console.error('Get sales order error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', requirePermission('write_sales'), async (req, res) => {
  try {
    const { shopId, services, validUntil, notes } = req.body;

    if (!shopId || !services || !Array.isArray(services) || services.length === 0) {
      return res.status(400).json({ error: 'Shop ID and services are required' });
    }

    const shop = await req.db.collection('shops').findOne({ _id: new ObjectId(shopId) });
    if (!shop) {
      return res.status(404).json({ error: 'Shop not found' });
    }

    if (req.user.role === 'salesperson' && shop.assignedSalesperson !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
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
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await req.db.collection('sales_orders').insertOne(salesOrder);

    req.io.to(req.user.id).emit('new-sales-order', { orderId: result.insertedId, salesOrder });

    res.status(201).json({ 
      message: 'Sales order created successfully', 
      orderId: result.insertedId,
      salesOrder,
    });
  } catch (error) {
    console.error('Create sales order error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id', requirePermission('write_sales'), async (req, res) => {
  try {
    const orderId = req.params.id;
    const updates = req.body;

    const existingOrder = await req.db.collection('sales_orders').findOne({ _id: new ObjectId(orderId) });
    if (!existingOrder) {
      return res.status(404).json({ error: 'Sales order not found' });
    }

    if (req.user.role === 'salesperson' && existingOrder.salespersonId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    delete updates._id;
    updates.updatedAt = new Date();

    if (updates.services) {
      updates.totalValue = updates.services.reduce((total, service) => {
        return total + (service.price * (service.quantity || 1));
      }, 0);
    }

    if (updates.validUntil) {
      updates.validUntil = new Date(updates.validUntil);
    }

    await req.db.collection('sales_orders').updateOne(
      { _id: new ObjectId(orderId) },
      { $set: updates }
    );

    req.io.to(req.user.id).emit('sales-order-updated', { orderId, updates });

    res.json({ message: 'Sales order updated successfully' });
  } catch (error) {
    console.error('Update sales order error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/:id/send', requirePermission('write_sales'), async (req, res) => {
  try {
    const orderId = req.params.id;

    const existingOrder = await req.db.collection('sales_orders').findOne({ _id: new ObjectId(orderId) });
    if (!existingOrder) {
      return res.status(404).json({ error: 'Sales order not found' });
    }

    if (req.user.role === 'salesperson' && existingOrder.salespersonId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await req.db.collection('sales_orders').updateOne(
      { _id: new ObjectId(orderId) },
      { $set: { status: 'sent', updatedAt: new Date() } }
    );

    req.io.to(req.user.id).emit('sales-order-sent', { orderId });

    res.json({ message: 'Sales order sent to client' });
  } catch (error) {
    console.error('Send sales order error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/:id/accept', requirePermission('write_sales'), async (req, res) => {
  try {
    const orderId = req.params.id;

    const existingOrder = await req.db.collection('sales_orders').findOne({ _id: new ObjectId(orderId) });
    if (!existingOrder) {
      return res.status(404).json({ error: 'Sales order not found' });
    }

    await req.db.collection('sales_orders').updateOne(
      { _id: new ObjectId(orderId) },
      { $set: { status: 'accepted', updatedAt: new Date() } }
    );

    await req.db.collection('shops').updateOne(
      { _id: new ObjectId(existingOrder.shopId) },
      { $set: { status: 'client', updatedAt: new Date() } }
    );

    req.io.to(existingOrder.salespersonId).emit('sales-order-accepted', { orderId });

    res.json({ message: 'Sales order accepted' });
  } catch (error) {
    console.error('Accept sales order error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', requirePermission('write_sales'), async (req, res) => {
  try {
    const orderId = req.params.id;

    const existingOrder = await req.db.collection('sales_orders').findOne({ _id: new ObjectId(orderId) });
    if (!existingOrder) {
      return res.status(404).json({ error: 'Sales order not found' });
    }

    if (req.user.role === 'salesperson' && existingOrder.salespersonId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await req.db.collection('sales_orders').deleteOne({ _id: new ObjectId(orderId) });

    req.io.to(req.user.id).emit('sales-order-deleted', { orderId });

    res.json({ message: 'Sales order deleted successfully' });
  } catch (error) {
    console.error('Delete sales order error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;