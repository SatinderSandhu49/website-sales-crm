import express from 'express';
import { ObjectId } from 'mongodb';
import { authenticateToken, requirePermission } from '../middleware/auth';

const router = express.Router();

router.use(authenticateToken);

router.get('/', requirePermission('read_shops'), async (req, res) => {
  try {
    const { territory, status, search } = req.query;
    let filter: any = {};

    if (req.user.role === 'salesperson') {
      filter.assignedSalesperson = req.user.id;
    }

    if (territory) {
      filter.territory = territory;
    }

    if (status) {
      filter.status = status;
    }

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { address: { $regex: search, $options: 'i' } },
        { contactPerson: { $regex: search, $options: 'i' } },
      ];
    }

    const shops = await req.db.collection('shops').find(filter).toArray();
    res.json({ shops });
  } catch (error) {
    console.error('Get shops error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/nearby', requirePermission('read_shops'), async (req, res) => {
  try {
    const { lat, lng, radius = 10 } = req.query;

    if (!lat || !lng) {
      return res.status(400).json({ error: 'Latitude and longitude are required' });
    }

    const radiusInRadians = parseFloat(radius as string) / 6371;

    const shops = await req.db.collection('shops').find({
      'coordinates.lat': {
        $gte: parseFloat(lat as string) - radiusInRadians,
        $lte: parseFloat(lat as string) + radiusInRadians,
      },
      'coordinates.lng': {
        $gte: parseFloat(lng as string) - radiusInRadians,
        $lte: parseFloat(lng as string) + radiusInRadians,
      },
    }).toArray();

    res.json({ shops });
  } catch (error) {
    console.error('Get nearby shops error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', requirePermission('read_shops'), async (req, res) => {
  try {
    const shop = await req.db.collection('shops').findOne({ _id: new ObjectId(req.params.id) });
    
    if (!shop) {
      return res.status(404).json({ error: 'Shop not found' });
    }

    if (req.user.role === 'salesperson' && shop.assignedSalesperson !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const meetings = await req.db.collection('meetings').find({ shopId: req.params.id }).toArray();
    const salesOrders = await req.db.collection('sales_orders').find({ shopId: req.params.id }).toArray();

    res.json({ shop, meetings, salesOrders });
  } catch (error) {
    console.error('Get shop error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', requirePermission('write_shops'), async (req, res) => {
  try {
    const {
      name,
      address,
      coordinates,
      contactPerson,
      contactEmail,
      contactPhone,
      businessType,
      potentialValue,
      notes,
    } = req.body;

    if (!name || !address || !coordinates) {
      return res.status(400).json({ error: 'Name, address, and coordinates are required' });
    }

    const shop = {
      name,
      address,
      coordinates,
      contactPerson: contactPerson || '',
      contactEmail: contactEmail || '',
      contactPhone: contactPhone || '',
      businessType: businessType || 'general',
      potentialValue: potentialValue || 0,
      status: 'prospect',
      assignedSalesperson: req.user.id,
      notes: notes || '',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await req.db.collection('shops').insertOne(shop);

    req.io.to(req.user.id).emit('new-shop', { shopId: result.insertedId, shop });

    res.status(201).json({ 
      message: 'Shop created successfully', 
      shopId: result.insertedId,
      shop,
    });
  } catch (error) {
    console.error('Create shop error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id', requirePermission('write_shops'), async (req, res) => {
  try {
    const shopId = req.params.id;
    const updates = req.body;

    const existingShop = await req.db.collection('shops').findOne({ _id: new ObjectId(shopId) });
    if (!existingShop) {
      return res.status(404).json({ error: 'Shop not found' });
    }

    if (req.user.role === 'salesperson' && existingShop.assignedSalesperson !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    delete updates._id;
    updates.updatedAt = new Date();

    await req.db.collection('shops').updateOne(
      { _id: new ObjectId(shopId) },
      { $set: updates }
    );

    req.io.to(req.user.id).emit('shop-updated', { shopId, updates });

    res.json({ message: 'Shop updated successfully' });
  } catch (error) {
    console.error('Update shop error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', requirePermission('write_shops'), async (req, res) => {
  try {
    const shopId = req.params.id;

    const existingShop = await req.db.collection('shops').findOne({ _id: new ObjectId(shopId) });
    if (!existingShop) {
      return res.status(404).json({ error: 'Shop not found' });
    }

    if (req.user.role === 'salesperson' && existingShop.assignedSalesperson !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await req.db.collection('shops').deleteOne({ _id: new ObjectId(shopId) });

    req.io.to(req.user.id).emit('shop-deleted', { shopId });

    res.json({ message: 'Shop deleted successfully' });
  } catch (error) {
    console.error('Delete shop error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;