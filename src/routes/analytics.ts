import express from 'express';
import { ObjectId } from 'mongodb';
import { authenticateToken, requireRole } from '../middleware/auth';

const router = express.Router();

router.use(authenticateToken);

router.get('/dashboard', async (req, res) => {
  try {
    let filter: any = {};
    
    if (req.user.role === 'salesperson') {
      filter = { salespersonId: req.user.id };
    }

    const [
      totalShops,
      activeShops,
      totalMeetings,
      upcomingMeetings,
      activeSalesOrders,
      activeRequests,
      revenueData,
    ] = await Promise.all([
      req.db.collection('shops').countDocuments(filter),
      req.db.collection('shops').countDocuments({ ...filter, status: { $in: ['interested', 'client'] } }),
      req.db.collection('meetings').countDocuments(filter),
      req.db.collection('meetings').countDocuments({ 
        ...filter, 
        scheduledDate: { $gte: new Date() },
        status: 'scheduled'
      }),
      req.db.collection('sales_orders').countDocuments({ ...filter, status: { $in: ['sent', 'accepted'] } }),
      req.db.collection('requests').countDocuments({ ...filter, status: { $in: ['open', 'in-progress'] } }),
      req.db.collection('sales_orders').aggregate([
        { $match: { ...filter, status: 'accepted' } },
        { $group: { _id: null, total: { $sum: '$totalValue' } } }
      ]).toArray(),
    ]);

    const totalRevenue = revenueData.length > 0 ? revenueData[0].total : 0;

    res.json({
      summary: {
        totalShops,
        activeShops,
        totalMeetings,
        upcomingMeetings,
        activeSalesOrders,
        activeRequests,
        totalRevenue,
      },
    });
  } catch (error) {
    console.error('Get dashboard analytics error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/sales-performance', async (req, res) => {
  try {
    const { period = '30' } = req.query;
    const days = parseInt(period as string);
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    let matchFilter: any = { createdAt: { $gte: startDate } };
    
    if (req.user.role === 'salesperson') {
      matchFilter.salespersonId = req.user.id;
    }

    const salesData = await req.db.collection('sales_orders').aggregate([
      { $match: matchFilter },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            day: { $dayOfMonth: '$createdAt' },
          },
          count: { $sum: 1 },
          value: { $sum: '$totalValue' },
          accepted: {
            $sum: { $cond: [{ $eq: ['$status', 'accepted'] }, 1, 0] }
          },
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
    ]).toArray();

    const meetingsData = await req.db.collection('meetings').aggregate([
      { $match: { ...matchFilter, status: 'completed' } },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
            day: { $dayOfMonth: '$createdAt' },
          },
          count: { $sum: 1 },
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
    ]).toArray();

    res.json({
      salesData,
      meetingsData,
      period: days,
    });
  } catch (error) {
    console.error('Get sales performance error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/conversion-funnel', async (req, res) => {
  try {
    let filter: any = {};
    
    if (req.user.role === 'salesperson') {
      filter.assignedSalesperson = req.user.id;
    }

    const [
      prospects,
      contacted,
      interested,
      clients,
    ] = await Promise.all([
      req.db.collection('shops').countDocuments({ ...filter, status: 'prospect' }),
      req.db.collection('shops').countDocuments({ ...filter, status: 'contacted' }),
      req.db.collection('shops').countDocuments({ ...filter, status: 'interested' }),
      req.db.collection('shops').countDocuments({ ...filter, status: 'client' }),
    ]);

    const total = prospects + contacted + interested + clients;

    res.json({
      funnel: {
        prospects: { count: prospects, percentage: total > 0 ? (prospects / total) * 100 : 0 },
        contacted: { count: contacted, percentage: total > 0 ? (contacted / total) * 100 : 0 },
        interested: { count: interested, percentage: total > 0 ? (interested / total) * 100 : 0 },
        clients: { count: clients, percentage: total > 0 ? (clients / total) * 100 : 0 },
      },
    });
  } catch (error) {
    console.error('Get conversion funnel error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/territory-performance', requireRole(['admin', 'manager']), async (req, res) => {
  try {
    const territoryData = await req.db.collection('users').aggregate([
      { $match: { role: 'salesperson', active: true } },
      {
        $lookup: {
          from: 'shops',
          localField: '_id',
          foreignField: 'assignedSalesperson',
          as: 'shops'
        }
      },
      {
        $lookup: {
          from: 'sales_orders',
          localField: '_id',
          foreignField: 'salespersonId',
          as: 'salesOrders'
        }
      },
      {
        $project: {
          name: 1,
          email: 1,
          territory: 1,
          totalShops: { $size: '$shops' },
          activeShops: {
            $size: {
              $filter: {
                input: '$shops',
                cond: { $in: ['$$this.status', ['interested', 'client']] }
              }
            }
          },
          totalRevenue: {
            $sum: {
              $map: {
                input: {
                  $filter: {
                    input: '$salesOrders',
                    cond: { $eq: ['$$this.status', 'accepted'] }
                  }
                },
                in: '$$this.totalValue'
              }
            }
          },
          pendingOrders: {
            $size: {
              $filter: {
                input: '$salesOrders',
                cond: { $eq: ['$$this.status', 'sent'] }
              }
            }
          }
        }
      },
      { $sort: { totalRevenue: -1 } }
    ]).toArray();

    res.json({ territoryData });
  } catch (error) {
    console.error('Get territory performance error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/activity-timeline', async (req, res) => {
  try {
    const { days = 7 } = req.query;
    const startDate = new Date(Date.now() - parseInt(days as string) * 24 * 60 * 60 * 1000);

    let userFilter: any = {};
    if (req.user.role === 'salesperson') {
      userFilter = { salespersonId: req.user.id };
    }

    const [meetings, salesOrders, requests] = await Promise.all([
      req.db.collection('meetings').find({ 
        ...userFilter, 
        createdAt: { $gte: startDate } 
      }).sort({ createdAt: -1 }).limit(20).toArray(),
      
      req.db.collection('sales_orders').find({ 
        ...userFilter, 
        createdAt: { $gte: startDate } 
      }).sort({ createdAt: -1 }).limit(20).toArray(),
      
      req.db.collection('requests').find({ 
        ...userFilter, 
        createdAt: { $gte: startDate } 
      }).sort({ createdAt: -1 }).limit(20).toArray(),
    ]);

    const timeline = [
      ...meetings.map(m => ({ ...m, type: 'meeting' })),
      ...salesOrders.map(s => ({ ...s, type: 'sales_order' })),
      ...requests.map(r => ({ ...r, type: 'request' })),
    ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    res.json({ timeline: timeline.slice(0, 50) });
  } catch (error) {
    console.error('Get activity timeline error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;