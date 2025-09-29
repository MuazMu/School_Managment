const express = require('express');
const router = express.Router();
const CalendarEvent = require('../models/CalendarEvent');
const Teacher = require('../models/Teacher');
const TeacherSchedule = require('../models/TeacherSchedule');
const Class = require('../models/Class');
const { authMiddleware, roleMiddleware, permissionMiddleware, branchAccessMiddleware } = require('../middleware/auth');
const logger = require('../utils/logger');
const { body, query, param, validationResult } = require('express-validator');

// POST /api/calendar/events - Create calendar event
router.post('/events', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'teacher', 'staff']),
  body('title').notEmpty().withMessage('Title is required'),
  body('eventType').notEmpty().withMessage('Event type is required'),
  body('timing.startDate').isISO8601().withMessage('Valid start date is required'),
  body('timing.endDate').isISO8601().withMessage('Valid end date is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const eventData = {
      ...req.body,
      organizationId: req.user.organizationId,
      branchId: req.body.branchId || (req.user.branchIds && req.user.branchIds[0])
    };

    // Generate event ID
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substr(2, 5);
    eventData.eventId = `EVT${timestamp}${random}`.toUpperCase();

    // Validate required fields
    const requiredFields = ['organizationId', 'branchId', 'title', 'eventType',
                          'timing.startDate', 'timing.endDate'];
    const missingFields = [];

    for (let field of requiredFields) {
      const fieldParts = field.split('.');
      let value = eventData;
      for (let part of fieldParts) {
        value = value?.[part];
      }
      if (!value) {
        missingFields.push(field);
      }
    }

    if (missingFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields',
        missingFields
      });
    }

    // Set organizer info
    if (!eventData.organizer) {
      eventData.organizer = {
        userId: req.user?.userId || 'system',
        name: req.user?.name || 'System',
        email: req.user?.email,
        role: req.user?.role
      };
    }

    // Set metadata
    eventData.metadata = {
      createdBy: req.user?.userId || 'system',
      tags: eventData.tags || []
    };

    // Check for conflicts if it's a physical event
    let conflicts = [];
    if (eventData.location?.type === 'physical' && eventData.location?.roomNumber) {
      const existingEvents = await CalendarEvent.find({
        'location.roomNumber': eventData.location.roomNumber,
        status: { $in: ['scheduled', 'tentative'] },
        $or: [
          {
            'timing.startDate': { $lt: eventData.timing.endDate },
            'timing.endDate': { $gt: eventData.timing.startDate }
          }
        ]
      }).select('eventId title timing').lean();

      conflicts = existingEvents.map(event => ({
        eventId: event.eventId,
        title: event.title,
        timing: event.timing
      }));
    }

    // Check participant availability
    const participantConflicts = [];
    if (eventData.participants && eventData.participants.length > 0) {
      for (let participant of eventData.participants) {
        if (participant.type === 'teacher' && participant.isRequired) {
          // Check teacher schedule conflicts
          const teacher = await Teacher.findOne({ userId: participant.userId });
          if (teacher) {
            const schedule = await TeacherSchedule.findOne({
              teacherId: teacher.teacherId,
              isActive: true
            });

            if (schedule) {
              // Check for class conflicts
              const eventDate = new Date(eventData.timing.startDate);
              const dayOfWeek = ['sunday', 'monday', 'tuesday', 'wednesday',
                                'thursday', 'friday', 'saturday'][eventDate.getDay()];

              for (let cls of schedule.classes) {
                const conflictingTimings = cls.timings.filter(t =>
                  t.dayOfWeek === dayOfWeek &&
                  ((eventData.timing.startTime >= t.startTime &&
                    eventData.timing.startTime < t.endTime) ||
                   (eventData.timing.endTime > t.startTime &&
                    eventData.timing.endTime <= t.endTime))
                );

                if (conflictingTimings.length > 0) {
                  participantConflicts.push({
                    participantName: participant.name,
                    conflictType: 'class',
                    className: cls.className,
                    timings: conflictingTimings
                  });
                }
              }
            }
          }
        }
      }
    }

    // Create event
    const event = new CalendarEvent(eventData);
    await event.save();

    // Create recurring events if needed
    let recurringEvents = [];
    if (event.recurrence.isRecurring) {
      const endDate = event.recurrence.endCondition.endDate ||
                     new Date(Date.now() + 365 * 24 * 60 * 60 * 1000); // 1 year default
      recurringEvents = event.generateOccurrences(
        event.timing.startDate,
        endDate
      ).slice(1); // Remove the first occurrence (it's the parent event)

      // Save recurring events
      for (let i = 0; i < recurringEvents.length; i++) {
        const recurringEvent = new CalendarEvent({
          ...recurringEvents[i],
          eventId: `${event.eventId}_R${i + 1}`,
          'recurrence.parentEventId': event.eventId
        });
        await recurringEvent.save();
      }
    }

    res.status(201).json({
      success: true,
      message: 'Event created successfully',
      data: {
        event,
        conflicts: conflicts.length > 0 ? conflicts : undefined,
        participantConflicts: participantConflicts.length > 0 ? participantConflicts : undefined,
        recurringEventsCreated: recurringEvents.length
      }
    });

  } catch (error) {
    console.error('Error creating event:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create event',
      error: error.message
    });
  }
});

// GET /api/calendar/events - Get events with filters
router.get('/events', [
  authMiddleware,
  roleMiddleware(['super_admin', 'admin', 'teacher', 'staff', 'student', 'parent']),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 })
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation errors',
        errors: errors.array()
      });
    }

    const {
      branchId,
      eventType,
      category,
      status,
      startDate,
      endDate,
      participant,
      search,
      page = 1,
      limit = 50,
      view = 'list' // list, calendar, agenda
    } = req.query;

    // Build query with user context
    const query = {
      organizationId: req.user.organizationId
    };

    // Add branch filter for non-admin users
    if (!['super_admin', 'admin'].includes(req.user.role)) {
      query.branchId = { $in: req.user.branchIds || [] };
    } else if (branchId) {
      query.branchId = branchId;
    }
    if (eventType) query.eventType = eventType;
    if (category) query.category = category;
    if (status) query.status = status;

    // Date range filter
    if (startDate || endDate) {
      query['timing.startDate'] = {};
      if (startDate) query['timing.startDate'].$gte = new Date(startDate);
      if (endDate) query['timing.startDate'].$lte = new Date(endDate);
    }

    // Participant filter
    if (participant) {
      query['participants.userId'] = participant;
    }

    // Search filter
    if (search) {
      query.$or = [
        { title: new RegExp(search, 'i') },
        { description: new RegExp(search, 'i') },
        { 'location.venue': new RegExp(search, 'i') }
      ];
    }

    // Exclude cancelled events unless specifically requested
    if (!status || status !== 'cancelled') {
      query['cancellation.isCancelled'] = { $ne: true };
    }

    // Calculate pagination
    const skip = (page - 1) * limit;

    // Execute query based on view type
    let events, total;

    if (view === 'calendar') {
      // For calendar view, get all events in date range without pagination
      [events, total] = await Promise.all([
        CalendarEvent.find(query)
          .select('eventId title eventType timing location status color isHoliday isExam isMandatory')
          .sort({ 'timing.startDate': 1 })
          .lean(),
        CalendarEvent.countDocuments(query)
      ]);
    } else if (view === 'agenda') {
      // For agenda view, group by date
      [events, total] = await Promise.all([
        CalendarEvent.find(query)
          .sort({ 'timing.startDate': 1 })
          .skip(skip)
          .limit(parseInt(limit))
          .lean(),
        CalendarEvent.countDocuments(query)
      ]);

      // Group events by date
      const groupedEvents = {};
      events.forEach(event => {
        const dateKey = event.timing.startDate.toISOString().split('T')[0];
        if (!groupedEvents[dateKey]) {
          groupedEvents[dateKey] = [];
        }
        groupedEvents[dateKey].push(event);
      });

      events = Object.entries(groupedEvents).map(([date, dayEvents]) => ({
        date,
        events: dayEvents
      }));
    } else {
      // Default list view
      [events, total] = await Promise.all([
        CalendarEvent.find(query)
          .sort({ 'timing.startDate': 1 })
          .skip(skip)
          .limit(parseInt(limit))
          .lean(),
        CalendarEvent.countDocuments(query)
      ]);
    }

    // Add virtual fields
    const currentTime = new Date();
    const eventsWithStatus = events.map(event => {
      if (view === 'agenda') {
        return {
          ...event,
          events: event.events.map(e => ({
            ...e,
            isUpcoming: e.timing.startDate > currentTime,
            isOngoing: e.timing.startDate <= currentTime && e.timing.endDate >= currentTime,
            isPast: e.timing.endDate < currentTime
          }))
        };
      }
      return {
        ...event,
        isUpcoming: event.timing.startDate > currentTime,
        isOngoing: event.timing.startDate <= currentTime && event.timing.endDate >= currentTime,
        isPast: event.timing.endDate < currentTime
      };
    });

    res.json({
      success: true,
      data: eventsWithStatus,
      pagination: view !== 'calendar' ? {
        current: parseInt(page),
        total: Math.ceil(total / limit),
        count: total,
        limit: parseInt(limit)
      } : { count: total },
      view
    });

  } catch (error) {
    console.error('Error fetching events:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch events',
      error: error.message
    });
  }
});

// GET /api/calendar/events/:id - Get specific event
router.get('/events/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;

    const event = await CalendarEvent.findOne({
      $or: [
        { eventId: id },
        { _id: id }
      ]
    }).lean();

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    // Get related events if it's a recurring event
    let relatedEvents = [];
    if (event.recurrence.isRecurring || event.recurrence.parentEventId) {
      const parentId = event.recurrence.parentEventId || event.eventId;
      relatedEvents = await CalendarEvent.find({
        $or: [
          { eventId: parentId },
          { 'recurrence.parentEventId': parentId }
        ],
        eventId: { $ne: event.eventId }
      })
        .select('eventId title timing status')
        .sort({ 'timing.startDate': 1 })
        .limit(10)
        .lean();
    }

    // Get participant details
    const participantDetails = await Promise.all(
      event.participants.map(async (participant) => {
        if (participant.type === 'teacher') {
          const teacher = await Teacher.findOne({ userId: participant.userId })
            .select('personalInfo professionalInfo')
            .lean();
          if (teacher) {
            return {
              ...participant,
              details: {
                name: `${teacher.personalInfo.firstName} ${teacher.personalInfo.lastName}`,
                department: teacher.professionalInfo.department,
                designation: teacher.professionalInfo.designation
              }
            };
          }
        }
        return participant;
      })
    );

    res.json({
      success: true,
      data: {
        ...event,
        participants: participantDetails,
        relatedEvents,
        isUpcoming: event.timing.startDate > new Date(),
        isOngoing: event.timing.startDate <= new Date() && event.timing.endDate >= new Date(),
        isPast: event.timing.endDate < new Date()
      }
    });

  } catch (error) {
    console.error('Error fetching event:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch event',
      error: error.message
    });
  }
});

// PUT /api/calendar/events/:id - Update event
router.put('/events/:id', authMiddleware, roleMiddleware(['admin', 'super_admin']), async (req, res) => {
  try {
    const { id } = req.params;
    const { updateRecurring = false } = req.query;
    const updates = req.body;

    // Prevent updating system fields
    delete updates.eventId;
    delete updates._id;
    delete updates.createdAt;

    // Find event
    const event = await CalendarEvent.findOne({
      $or: [
        { eventId: id },
        { _id: id }
      ]
    });

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    // Check if updating recurring events
    if (updateRecurring === 'true' && (event.recurrence.isRecurring || event.recurrence.parentEventId)) {
      const parentId = event.recurrence.parentEventId || event.eventId;

      // Update all recurring events
      const result = await CalendarEvent.updateMany(
        {
          $or: [
            { eventId: parentId },
            { 'recurrence.parentEventId': parentId }
          ]
        },
        {
          ...updates,
          'metadata.updatedBy': req.user?.userId || 'system'
        }
      );

      return res.json({
        success: true,
        message: 'Recurring events updated successfully',
        data: {
          updated: result.modifiedCount
        }
      });
    }

    // Update single event
    Object.assign(event, updates, {
      'metadata.updatedBy': req.user?.userId || 'system'
    });

    // If this was part of a recurring series, mark it as an exception
    if (event.recurrence.parentEventId) {
      event.recurrence.isException = true;
    }

    await event.save();

    // Send notifications if requested
    if (updates.notifications?.onUpdate) {
      // TODO: Implement notification sending
    }

    res.json({
      success: true,
      message: 'Event updated successfully',
      data: event
    });

  } catch (error) {
    console.error('Error updating event:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update event',
      error: error.message
    });
  }
});

// DELETE /api/calendar/events/:id - Delete event
router.delete('/events/:id', authMiddleware, roleMiddleware(['admin', 'super_admin']), async (req, res) => {
  try {
    const { id } = req.params;
    const { deleteRecurring = false, permanent = false } = req.query;

    // Find event
    const event = await CalendarEvent.findOne({
      $or: [
        { eventId: id },
        { _id: id }
      ]
    });

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    if (permanent === 'true') {
      // Permanent deletion
      let result;
      if (deleteRecurring === 'true' && (event.recurrence.isRecurring || event.recurrence.parentEventId)) {
        const parentId = event.recurrence.parentEventId || event.eventId;
        result = await CalendarEvent.deleteMany({
          $or: [
            { eventId: parentId },
            { 'recurrence.parentEventId': parentId }
          ]
        });
      } else {
        result = await CalendarEvent.deleteOne({ eventId: event.eventId });
      }

      return res.json({
        success: true,
        message: 'Event(s) permanently deleted',
        data: {
          deleted: result.deletedCount
        }
      });
    }

    // Soft delete (cancellation)
    if (deleteRecurring === 'true' && (event.recurrence.isRecurring || event.recurrence.parentEventId)) {
      const parentId = event.recurrence.parentEventId || event.eventId;

      const result = await CalendarEvent.updateMany(
        {
          $or: [
            { eventId: parentId },
            { 'recurrence.parentEventId': parentId }
          ]
        },
        {
          status: 'cancelled',
          'cancellation.isCancelled': true,
          'cancellation.cancelledBy': req.user?.userId || 'system',
          'cancellation.cancelledAt': new Date(),
          'cancellation.reason': req.body.reason || 'Event cancelled'
        }
      );

      return res.json({
        success: true,
        message: 'Recurring events cancelled successfully',
        data: {
          cancelled: result.modifiedCount
        }
      });
    }

    // Cancel single event
    event.status = 'cancelled';
    event.cancellation = {
      isCancelled: true,
      cancelledBy: req.user?.userId || 'system',
      cancelledAt: new Date(),
      reason: req.body.reason || 'Event cancelled'
    };

    await event.save();

    // Send cancellation notifications if requested
    if (event.notifications?.onCancel) {
      // TODO: Implement notification sending
    }

    res.json({
      success: true,
      message: 'Event cancelled successfully',
      data: event
    });

  } catch (error) {
    console.error('Error deleting event:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete event',
      error: error.message
    });
  }
});

// GET /api/calendar/timetable - Get class timetables
router.get('/timetable', authMiddleware, async (req, res) => {
  try {
    const {
      organizationId,
      branchId,
      teacherId,
      classId,
      week,
      date
    } = req.query;

    // Build base query
    const query = { isActive: true };

    if (organizationId) query.organizationId = organizationId;
    if (branchId) query.branchId = branchId;
    if (teacherId) query.teacherId = teacherId;

    // Get schedules
    let schedules = await TeacherSchedule.find(query).lean();

    // Filter by class if specified
    if (classId) {
      schedules = schedules.map(schedule => ({
        ...schedule,
        classes: schedule.classes.filter(cls => cls.classId === classId)
      })).filter(schedule => schedule.classes.length > 0);
    }

    // Build timetable view
    const timetable = {
      monday: [],
      tuesday: [],
      wednesday: [],
      thursday: [],
      friday: [],
      saturday: [],
      sunday: []
    };

    schedules.forEach(schedule => {
      schedule.classes.forEach(cls => {
        if (!cls.isActive) return;

        cls.timings.forEach(timing => {
          timetable[timing.dayOfWeek].push({
            scheduleId: schedule.scheduleId,
            teacherId: schedule.teacherId,
            teacherName: schedule.teacherName,
            classId: cls.classId,
            className: cls.className,
            section: cls.section,
            subjectName: cls.subjectName,
            roomNumber: cls.roomNumber,
            period: timing.period,
            startTime: timing.startTime,
            endTime: timing.endTime,
            duration: timing.duration,
            type: timing.type,
            isOnline: cls.isOnline,
            meetingLink: cls.meetingLink
          });
        });
      });
    });

    // Sort each day by start time
    Object.keys(timetable).forEach(day => {
      timetable[day].sort((a, b) => a.startTime.localeCompare(b.startTime));
    });

    // Get week dates if week is specified
    let weekDates = {};
    if (week || date) {
      const startDate = date ? new Date(date) : new Date();
      const weekStart = new Date(startDate);
      weekStart.setDate(startDate.getDate() - startDate.getDay()); // Start from Sunday

      ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'].forEach((day, index) => {
        const dayDate = new Date(weekStart);
        dayDate.setDate(weekStart.getDate() + index);
        weekDates[day] = dayDate.toISOString().split('T')[0];
      });
    }

    // Get holidays and special events for the week
    let specialEvents = [];
    if (weekDates.sunday) {
      const weekEnd = new Date(weekDates.saturday);
      weekEnd.setDate(weekEnd.getDate() + 1);

      specialEvents = await CalendarEvent.find({
        organizationId,
        branchId,
        eventType: { $in: ['holiday', 'exam', 'cultural-event', 'sports-event'] },
        'timing.startDate': {
          $gte: new Date(weekDates.sunday),
          $lt: weekEnd
        },
        status: { $ne: 'cancelled' }
      })
        .select('eventId title eventType timing isHoliday isExam')
        .lean();
    }

    res.json({
      success: true,
      data: {
        timetable,
        weekDates,
        specialEvents,
        summary: {
          totalClasses: Object.values(timetable).reduce((sum, day) => sum + day.length, 0),
          teachersCount: [...new Set(Object.values(timetable).flat().map(c => c.teacherId))].length,
          subjectsCount: [...new Set(Object.values(timetable).flat().map(c => c.subjectName))].length
        }
      }
    });

  } catch (error) {
    console.error('Error fetching timetable:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch timetable',
      error: error.message
    });
  }
});

// POST /api/calendar/events/:id/attendance - Mark attendance for an event
router.post('/events/:id/attendance', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { attendance } = req.body;

    if (!attendance || !Array.isArray(attendance)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid attendance data'
      });
    }

    const event = await CalendarEvent.findOne({
      $or: [
        { eventId: id },
        { _id: id }
      ]
    });

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    // Update attendance for each participant
    attendance.forEach(record => {
      const participant = event.participants.find(p => p.userId === record.userId);
      if (participant) {
        participant.attendance = {
          status: record.status,
          checkInTime: record.checkInTime ? new Date(record.checkInTime) : undefined,
          checkOutTime: record.checkOutTime ? new Date(record.checkOutTime) : undefined,
          duration: record.duration
        };
      }
    });

    // Update event status if needed
    if (event.status === 'scheduled') {
      event.status = 'completed';
    }

    await event.save();

    res.json({
      success: true,
      message: 'Attendance marked successfully',
      data: {
        eventId: event.eventId,
        totalParticipants: event.participants.length,
        present: event.participants.filter(p => p.attendance?.status === 'present').length,
        absent: event.participants.filter(p => p.attendance?.status === 'absent').length,
        late: event.participants.filter(p => p.attendance?.status === 'late').length
      }
    });

  } catch (error) {
    console.error('Error marking attendance:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to mark attendance',
      error: error.message
    });
  }
});

// POST /api/calendar/events/:id/feedback - Submit feedback for an event
router.post('/events/:id/feedback', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const { rating, comments } = req.body;

    const event = await CalendarEvent.findOne({
      $or: [
        { eventId: id },
        { _id: id }
      ]
    });

    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    if (!event.feedback.isEnabled) {
      return res.status(400).json({
        success: false,
        message: 'Feedback is not enabled for this event'
      });
    }

    // Add feedback
    const feedbackEntry = {
      userId: req.user?.userId || 'anonymous',
      name: req.user?.name || 'Anonymous',
      rating,
      comments,
      submittedAt: new Date()
    };

    event.feedback.responses.push(feedbackEntry);

    // Calculate average rating
    const totalRating = event.feedback.responses.reduce((sum, r) => sum + (r.rating || 0), 0);
    event.feedback.averageRating = totalRating / event.feedback.responses.length;

    await event.save();

    res.json({
      success: true,
      message: 'Feedback submitted successfully',
      data: {
        eventId: event.eventId,
        totalResponses: event.feedback.responses.length,
        averageRating: event.feedback.averageRating
      }
    });

  } catch (error) {
    console.error('Error submitting feedback:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to submit feedback',
      error: error.message
    });
  }
});

// GET /api/calendar/holidays - Get holidays
router.get('/holidays', authMiddleware, async (req, res) => {
  try {
    const { organizationId, branchId, year } = req.query;

    const query = {
      isHoliday: true,
      status: { $ne: 'cancelled' }
    };

    if (organizationId) query.organizationId = organizationId;
    if (branchId) query.branchId = branchId;

    if (year) {
      const startDate = new Date(`${year}-01-01`);
      const endDate = new Date(`${year}-12-31`);
      query['timing.startDate'] = { $gte: startDate, $lte: endDate };
    }

    const holidays = await CalendarEvent.find(query)
      .select('eventId title timing description')
      .sort({ 'timing.startDate': 1 })
      .lean();

    // Group holidays by month
    const groupedHolidays = {};
    holidays.forEach(holiday => {
      const monthKey = holiday.timing.startDate.toISOString().substring(0, 7);
      if (!groupedHolidays[monthKey]) {
        groupedHolidays[monthKey] = [];
      }
      groupedHolidays[monthKey].push(holiday);
    });

    res.json({
      success: true,
      data: {
        holidays,
        grouped: groupedHolidays,
        total: holidays.length
      }
    });

  } catch (error) {
    console.error('Error fetching holidays:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch holidays',
      error: error.message
    });
  }
});

module.exports = router;