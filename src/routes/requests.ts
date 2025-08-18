import express from 'express';
import { ObjectId } from 'mongodb';
import { authenticateToken, requirePermission } from '../middleware/auth';

const router = express.Router();

router.use(authenticateToken);

router.get('/', requirePermission('read_requests'), async (req, res) => {
  try {
    const { shopId, status, priority, type } = req.query;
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

    if (priority) {
      filter.priority = priority;
    }

    if (type) {
      filter.type = type;
    }

    const requests = await req.db.collection('requests')
      .find(filter)
      .sort({ createdAt: -1 })
      .toArray();

    const enrichedRequests = await Promise.all(
      requests.map(async (request) => {
        const shop = await req.db.collection('shops').findOne({ _id: new ObjectId(request.shopId) });
        return { ...request, shop };
      })
    );

    res.json({ requests: enrichedRequests });
  } catch (error) {
    console.error('Get requests error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/active', requirePermission('read_requests'), async (req, res) => {
  try {
    let filter: any = { status: { $in: ['open', 'in-progress', 'waiting'] } };

    if (req.user.role === 'salesperson') {
      filter.salespersonId = req.user.id;
    }

    const requests = await req.db.collection('requests')
      .find(filter)
      .sort({ priority: 1, createdAt: -1 })
      .toArray();

    const enrichedRequests = await Promise.all(
      requests.map(async (request) => {
        const shop = await req.db.collection('shops').findOne({ _id: new ObjectId(request.shopId) });
        return { ...request, shop };
      })
    );

    res.json({ requests: enrichedRequests });
  } catch (error) {
    console.error('Get active requests error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', requirePermission('read_requests'), async (req, res) => {
  try {
    const request = await req.db.collection('requests').findOne({ _id: new ObjectId(req.params.id) });
    
    if (!request) {
      return res.status(404).json({ error: 'Request not found' });
    }

    if (req.user.role === 'salesperson' && request.salespersonId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const shop = await req.db.collection('shops').findOne({ _id: new ObjectId(request.shopId) });

    res.json({ request: { ...request, shop } });
  } catch (error) {
    console.error('Get request error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', requirePermission('write_requests'), async (req, res) => {
  try {
    const { shopId, type, priority, description, dueDate, notes } = req.body;

    if (!shopId || !type || !description) {
      return res.status(400).json({ error: 'Shop ID, type, and description are required' });
    }

    const shop = await req.db.collection('shops').findOne({ _id: new ObjectId(shopId) });
    if (!shop) {
      return res.status(404).json({ error: 'Shop not found' });
    }

    if (req.user.role === 'salesperson' && shop.assignedSalesperson !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const request = {
      shopId,
      salespersonId: req.user.id,
      type,
      priority: priority || 'medium',
      description,
      status: 'open',
      dueDate: dueDate ? new Date(dueDate) : null,
      notes: notes || '',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await req.db.collection('requests').insertOne(request);

    req.io.to(req.user.id).emit('new-request', { requestId: result.insertedId, request });

    res.status(201).json({ 
      message: 'Request created successfully', 
      requestId: result.insertedId,
      request,
    });
  } catch (error) {
    console.error('Create request error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id', requirePermission('write_requests'), async (req, res) => {
  try {
    const requestId = req.params.id;
    const updates = req.body;

    const existingRequest = await req.db.collection('requests').findOne({ _id: new ObjectId(requestId) });
    if (!existingRequest) {
      return res.status(404).json({ error: 'Request not found' });
    }

    if (req.user.role === 'salesperson' && existingRequest.salespersonId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    delete updates._id;
    updates.updatedAt = new Date();

    if (updates.dueDate) {
      updates.dueDate = new Date(updates.dueDate);
    }

    await req.db.collection('requests').updateOne(
      { _id: new ObjectId(requestId) },
      { $set: updates }
    );

    req.io.to(req.user.id).emit('request-updated', { requestId, updates });

    res.json({ message: 'Request updated successfully' });
  } catch (error) {
    console.error('Update request error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/:id/close', requirePermission('write_requests'), async (req, res) => {
  try {
    const requestId = req.params.id;
    const { resolution } = req.body;

    const existingRequest = await req.db.collection('requests').findOne({ _id: new ObjectId(requestId) });
    if (!existingRequest) {
      return res.status(404).json({ error: 'Request not found' });
    }

    if (req.user.role === 'salesperson' && existingRequest.salespersonId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const updates = {
      status: 'completed',
      resolution: resolution || 'Completed',
      completedAt: new Date(),
      updatedAt: new Date(),
    };

    await req.db.collection('requests').updateOne(
      { _id: new ObjectId(requestId) },
      { $set: updates }
    );

    req.io.to(req.user.id).emit('request-completed', { requestId, updates });

    res.json({ message: 'Request marked as completed' });
  } catch (error) {
    console.error('Close request error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', requirePermission('write_requests'), async (req, res) => {
  try {
    const requestId = req.params.id;

    const existingRequest = await req.db.collection('requests').findOne({ _id: new ObjectId(requestId) });
    if (!existingRequest) {
      return res.status(404).json({ error: 'Request not found' });
    }

    if (req.user.role === 'salesperson' && existingRequest.salespersonId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await req.db.collection('requests').deleteOne({ _id: new ObjectId(requestId) });

    req.io.to(req.user.id).emit('request-deleted', { requestId });

    res.json({ message: 'Request deleted successfully' });
  } catch (error) {
    console.error('Delete request error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;