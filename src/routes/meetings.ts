import express from 'express';
import { ObjectId } from 'mongodb';
import { authenticateToken, requirePermission } from '../middleware/auth';

const router = express.Router();

router.use(authenticateToken);

router.get('/', requirePermission('read_meetings'), async (req, res) => {
  try {
    const { shopId, status, date, upcoming } = req.query;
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

    if (date) {
      const targetDate = new Date(date as string);
      const nextDay = new Date(targetDate);
      nextDay.setDate(nextDay.getDate() + 1);
      
      filter.scheduledDate = {
        $gte: targetDate,
        $lt: nextDay,
      };
    }

    if (upcoming === 'true') {
      filter.scheduledDate = { $gte: new Date() };
      filter.status = { $in: ['scheduled'] };
    }

    const meetings = await req.db.collection('meetings')
      .find(filter)
      .sort({ scheduledDate: 1 })
      .toArray();

    const enrichedMeetings = await Promise.all(
      meetings.map(async (meeting) => {
        const shop = await req.db.collection('shops').findOne({ _id: new ObjectId(meeting.shopId) });
        return { ...meeting, shop };
      })
    );

    res.json({ meetings: enrichedMeetings });
  } catch (error) {
    console.error('Get meetings error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.get('/:id', requirePermission('read_meetings'), async (req, res) => {
  try {
    const meeting = await req.db.collection('meetings').findOne({ _id: new ObjectId(req.params.id) });
    
    if (!meeting) {
      return res.status(404).json({ error: 'Meeting not found' });
    }

    if (req.user.role === 'salesperson' && meeting.salespersonId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const shop = await req.db.collection('shops').findOne({ _id: new ObjectId(meeting.shopId) });

    res.json({ meeting: { ...meeting, shop } });
  } catch (error) {
    console.error('Get meeting error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/', requirePermission('write_meetings'), async (req, res) => {
  try {
    const { shopId, scheduledDate, duration, type, notes } = req.body;

    if (!shopId || !scheduledDate) {
      return res.status(400).json({ error: 'Shop ID and scheduled date are required' });
    }

    const shop = await req.db.collection('shops').findOne({ _id: new ObjectId(shopId) });
    if (!shop) {
      return res.status(404).json({ error: 'Shop not found' });
    }

    if (req.user.role === 'salesperson' && shop.assignedSalesperson !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const meeting = {
      shopId,
      salespersonId: req.user.id,
      scheduledDate: new Date(scheduledDate),
      duration: duration || 60,
      type: type || 'initial',
      status: 'scheduled',
      notes: notes || '',
      outcome: '',
      nextActions: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await req.db.collection('meetings').insertOne(meeting);

    req.io.to(req.user.id).emit('new-meeting', { meetingId: result.insertedId, meeting });

    res.status(201).json({ 
      message: 'Meeting scheduled successfully', 
      meetingId: result.insertedId,
      meeting,
    });
  } catch (error) {
    console.error('Create meeting error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.put('/:id', requirePermission('write_meetings'), async (req, res) => {
  try {
    const meetingId = req.params.id;
    const updates = req.body;

    const existingMeeting = await req.db.collection('meetings').findOne({ _id: new ObjectId(meetingId) });
    if (!existingMeeting) {
      return res.status(404).json({ error: 'Meeting not found' });
    }

    if (req.user.role === 'salesperson' && existingMeeting.salespersonId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    delete updates._id;
    updates.updatedAt = new Date();

    if (updates.scheduledDate) {
      updates.scheduledDate = new Date(updates.scheduledDate);
    }

    await req.db.collection('meetings').updateOne(
      { _id: new ObjectId(meetingId) },
      { $set: updates }
    );

    req.io.to(req.user.id).emit('meeting-updated', { meetingId, updates });

    res.json({ message: 'Meeting updated successfully' });
  } catch (error) {
    console.error('Update meeting error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.post('/:id/complete', requirePermission('write_meetings'), async (req, res) => {
  try {
    const meetingId = req.params.id;
    const { outcome, notes, nextActions } = req.body;

    const existingMeeting = await req.db.collection('meetings').findOne({ _id: new ObjectId(meetingId) });
    if (!existingMeeting) {
      return res.status(404).json({ error: 'Meeting not found' });
    }

    if (req.user.role === 'salesperson' && existingMeeting.salespersonId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    const updates = {
      status: 'completed',
      outcome: outcome || '',
      notes: (existingMeeting.notes || '') + (notes ? `\n\nCompleted: ${notes}` : ''),
      nextActions: nextActions || [],
      updatedAt: new Date(),
    };

    await req.db.collection('meetings').updateOne(
      { _id: new ObjectId(meetingId) },
      { $set: updates }
    );

    if (outcome === 'interested' || outcome === 'demo_requested') {
      await req.db.collection('shops').updateOne(
        { _id: new ObjectId(existingMeeting.shopId) },
        { $set: { status: 'interested', updatedAt: new Date() } }
      );
    }

    req.io.to(req.user.id).emit('meeting-completed', { meetingId, updates });

    res.json({ message: 'Meeting marked as completed' });
  } catch (error) {
    console.error('Complete meeting error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

router.delete('/:id', requirePermission('write_meetings'), async (req, res) => {
  try {
    const meetingId = req.params.id;

    const existingMeeting = await req.db.collection('meetings').findOne({ _id: new ObjectId(meetingId) });
    if (!existingMeeting) {
      return res.status(404).json({ error: 'Meeting not found' });
    }

    if (req.user.role === 'salesperson' && existingMeeting.salespersonId !== req.user.id) {
      return res.status(403).json({ error: 'Access denied' });
    }

    await req.db.collection('meetings').deleteOne({ _id: new ObjectId(meetingId) });

    req.io.to(req.user.id).emit('meeting-deleted', { meetingId });

    res.json({ message: 'Meeting deleted successfully' });
  } catch (error) {
    console.error('Delete meeting error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;