const mongoose = require('mongoose');

const calendarEventSchema = new mongoose.Schema({
  eventId: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  organizationId: {
    type: String,
    required: true,
    index: true
  },
  branchId: {
    type: String,
    required: true,
    index: true
  },
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  eventType: {
    type: String,
    enum: ['meeting', 'class', 'exam', 'holiday', 'workshop', 'seminar',
           'parent-teacher-meeting', 'cultural-event', 'sports-event',
           'field-trip', 'vacation', 'training', 'conference', 'other'],
    required: true,
    index: true
  },
  category: {
    type: String,
    enum: ['academic', 'administrative', 'cultural', 'sports', 'holiday', 'personal', 'other'],
    default: 'academic'
  },
  priority: {
    type: String,
    enum: ['low', 'medium', 'high', 'urgent'],
    default: 'medium'
  },
  status: {
    type: String,
    enum: ['scheduled', 'in-progress', 'completed', 'cancelled', 'postponed', 'tentative'],
    default: 'scheduled',
    index: true
  },
  timing: {
    startDate: {
      type: Date,
      required: true,
      index: true
    },
    endDate: {
      type: Date,
      required: true
    },
    startTime: String,
    endTime: String,
    duration: Number, // in minutes
    isAllDay: {
      type: Boolean,
      default: false
    },
    timezone: {
      type: String,
      default: 'UTC'
    }
  },
  location: {
    type: {
      type: String,
      enum: ['physical', 'online', 'hybrid'],
      default: 'physical'
    },
    venue: String,
    roomNumber: String,
    building: String,
    address: {
      street: String,
      city: String,
      state: String,
      country: String,
      pinCode: String
    },
    onlineDetails: {
      platform: {
        type: String,
        enum: ['zoom', 'teams', 'meet', 'webex', 'other']
      },
      meetingLink: String,
      meetingId: String,
      passcode: String,
      dialInNumbers: [String]
    },
    capacity: Number,
    facilities: [String]
  },
  recurrence: {
    isRecurring: {
      type: Boolean,
      default: false
    },
    pattern: {
      type: String,
      enum: ['daily', 'weekly', 'bi-weekly', 'monthly', 'yearly', 'custom']
    },
    frequency: Number,
    interval: Number,
    daysOfWeek: [{
      type: String,
      enum: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
    }],
    dayOfMonth: Number,
    monthOfYear: Number,
    endCondition: {
      type: {
        type: String,
        enum: ['never', 'after-occurrences', 'by-date']
      },
      occurrences: Number,
      endDate: Date
    },
    exceptions: [{
      date: Date,
      skip: Boolean,
      reschedule: {
        newDate: Date,
        newTime: String
      }
    }],
    parentEventId: String, // For tracking the parent recurring event
    occurrenceNumber: Number
  },
  organizer: {
    userId: String,
    name: String,
    email: String,
    phone: String,
    role: String,
    department: String
  },
  participants: [{
    userId: String,
    name: String,
    email: String,
    role: {
      type: String,
      enum: ['organizer', 'presenter', 'attendee', 'optional', 'resource']
    },
    type: {
      type: String,
      enum: ['teacher', 'student', 'parent', 'staff', 'external', 'resource']
    },
    status: {
      type: String,
      enum: ['invited', 'accepted', 'declined', 'tentative', 'no-response'],
      default: 'invited'
    },
    attendance: {
      status: {
        type: String,
        enum: ['present', 'absent', 'late', 'excused', 'not-marked'],
        default: 'not-marked'
      },
      checkInTime: Date,
      checkOutTime: Date,
      duration: Number // in minutes
    },
    isRequired: {
      type: Boolean,
      default: true
    },
    notes: String
  }],
  targetAudience: {
    allTeachers: Boolean,
    allStudents: Boolean,
    allParents: Boolean,
    specificGrades: [String],
    specificClasses: [String],
    specificDepartments: [String],
    specificRoles: [String],
    specificUsers: [String]
  },
  resources: [{
    resourceId: String,
    type: {
      type: String,
      enum: ['projector', 'computer', 'whiteboard', 'audio-system',
             'video-equipment', 'laboratory', 'sports-equipment', 'vehicle', 'other']
    },
    name: String,
    quantity: Number,
    status: {
      type: String,
      enum: ['requested', 'approved', 'allocated', 'unavailable'],
      default: 'requested'
    },
    notes: String
  }],
  agenda: [{
    itemNumber: Number,
    title: String,
    duration: Number, // in minutes
    presenter: {
      userId: String,
      name: String
    },
    description: String,
    attachments: [String]
  }],
  attachments: [{
    type: {
      type: String,
      enum: ['agenda', 'presentation', 'minutes', 'report', 'image', 'video', 'other']
    },
    name: String,
    url: String,
    uploadedBy: String,
    uploadedAt: Date,
    size: Number
  }],
  reminders: [{
    type: {
      type: String,
      enum: ['email', 'sms', 'push', 'in-app'],
      default: 'email'
    },
    timing: {
      value: Number,
      unit: {
        type: String,
        enum: ['minutes', 'hours', 'days', 'weeks'],
        default: 'hours'
      }
    },
    recipients: {
      type: String,
      enum: ['all', 'organizer', 'required', 'optional'],
      default: 'all'
    },
    sent: {
      type: Boolean,
      default: false
    },
    sentAt: Date
  }],
  notifications: {
    onCreate: {
      type: Boolean,
      default: true
    },
    onUpdate: {
      type: Boolean,
      default: true
    },
    onCancel: {
      type: Boolean,
      default: true
    },
    beforeEvent: {
      enabled: Boolean,
      timing: Number // in minutes
    }
  },
  visibility: {
    type: String,
    enum: ['public', 'private', 'organization', 'branch', 'department', 'participants-only'],
    default: 'organization'
  },
  accessControl: {
    canEdit: [String], // User IDs or role types
    canView: [String],
    canDelete: [String],
    isRestricted: {
      type: Boolean,
      default: false
    }
  },
  cancellation: {
    isCancelled: {
      type: Boolean,
      default: false
    },
    cancelledBy: String,
    cancelledAt: Date,
    reason: String,
    notificationSent: Boolean
  },
  feedback: {
    isEnabled: {
      type: Boolean,
      default: false
    },
    formUrl: String,
    responses: [{
      userId: String,
      name: String,
      rating: {
        type: Number,
        min: 1,
        max: 5
      },
      comments: String,
      submittedAt: Date
    }],
    averageRating: Number
  },
  relatedEvents: [{
    eventId: String,
    relationship: {
      type: String,
      enum: ['prerequisite', 'follow-up', 'parallel', 'conflict', 'related']
    },
    title: String
  }],
  metadata: {
    createdBy: String,
    updatedBy: String,
    importedFrom: {
      source: String,
      originalId: String,
      importedAt: Date
    },
    lastSyncedAt: Date,
    tags: [String],
    customFields: mongoose.Schema.Types.Mixed
  },
  color: {
    type: String,
    default: '#4285F4'
  },
  isHoliday: {
    type: Boolean,
    default: false,
    index: true
  },
  isExam: {
    type: Boolean,
    default: false,
    index: true
  },
  isMandatory: {
    type: Boolean,
    default: false
  },
  version: {
    type: Number,
    default: 1
  }
}, {
  timestamps: true
});

// Indexes for performance
calendarEventSchema.index({ 'timing.startDate': 1, 'timing.endDate': 1 });
calendarEventSchema.index({ organizationId: 1, branchId: 1, eventType: 1 });
calendarEventSchema.index({ 'organizer.userId': 1 });
calendarEventSchema.index({ 'participants.userId': 1 });
calendarEventSchema.index({ status: 1, 'timing.startDate': 1 });

// Virtual for checking if event is upcoming
calendarEventSchema.virtual('isUpcoming').get(function() {
  return this.timing.startDate > new Date() && this.status === 'scheduled';
});

// Virtual for checking if event is ongoing
calendarEventSchema.virtual('isOngoing').get(function() {
  const now = new Date();
  return this.timing.startDate <= now && this.timing.endDate >= now &&
         this.status === 'in-progress';
});

// Method to check for conflicts with another event
calendarEventSchema.methods.conflictsWith = function(otherEvent) {
  // Check if events overlap in time
  const thisStart = this.timing.startDate;
  const thisEnd = this.timing.endDate;
  const otherStart = otherEvent.timing.startDate;
  const otherEnd = otherEvent.timing.endDate;

  const timeOverlap = (thisStart < otherEnd) && (thisEnd > otherStart);

  if (!timeOverlap) return false;

  // Check if same location (for physical events)
  if (this.location.type === 'physical' && otherEvent.location.type === 'physical') {
    if (this.location.roomNumber === otherEvent.location.roomNumber) {
      return true;
    }
  }

  // Check if same participants are required in both
  const thisRequired = this.participants.filter(p => p.isRequired).map(p => p.userId);
  const otherRequired = otherEvent.participants.filter(p => p.isRequired).map(p => p.userId);
  const commonRequired = thisRequired.filter(id => otherRequired.includes(id));

  return commonRequired.length > 0;
};

// Method to generate occurrences for recurring events
calendarEventSchema.methods.generateOccurrences = function(startDate, endDate) {
  const occurrences = [];

  if (!this.recurrence.isRecurring) {
    return [this];
  }

  // Logic to generate occurrences based on recurrence pattern
  // This is a simplified version - would need more complex logic for all patterns
  let currentDate = new Date(this.timing.startDate);
  let occurrenceCount = 0;

  while (currentDate <= endDate) {
    if (currentDate >= startDate) {
      // Check if this date is not in exceptions
      const isException = this.recurrence.exceptions.some(
        ex => ex.date.toDateString() === currentDate.toDateString() && ex.skip
      );

      if (!isException) {
        occurrences.push({
          ...this.toObject(),
          timing: {
            ...this.timing,
            startDate: new Date(currentDate),
            endDate: new Date(currentDate.getTime() +
                             (this.timing.endDate - this.timing.startDate))
          },
          occurrenceNumber: occurrenceCount
        });
      }
    }

    // Move to next occurrence based on pattern
    switch (this.recurrence.pattern) {
      case 'daily':
        currentDate.setDate(currentDate.getDate() + (this.recurrence.interval || 1));
        break;
      case 'weekly':
        currentDate.setDate(currentDate.getDate() + 7 * (this.recurrence.interval || 1));
        break;
      case 'monthly':
        currentDate.setMonth(currentDate.getMonth() + (this.recurrence.interval || 1));
        break;
      case 'yearly':
        currentDate.setFullYear(currentDate.getFullYear() + (this.recurrence.interval || 1));
        break;
    }

    occurrenceCount++;

    // Check end conditions
    if (this.recurrence.endCondition.type === 'after-occurrences' &&
        occurrenceCount >= this.recurrence.endCondition.occurrences) {
      break;
    }
    if (this.recurrence.endCondition.type === 'by-date' &&
        currentDate > this.recurrence.endCondition.endDate) {
      break;
    }
  }

  return occurrences;
};

// Method to send reminders
calendarEventSchema.methods.sendReminders = async function() {
  const now = new Date();

  for (let reminder of this.reminders) {
    if (!reminder.sent) {
      let reminderTime;
      const eventTime = this.timing.startDate;

      switch (reminder.timing.unit) {
        case 'minutes':
          reminderTime = new Date(eventTime.getTime() - reminder.timing.value * 60000);
          break;
        case 'hours':
          reminderTime = new Date(eventTime.getTime() - reminder.timing.value * 3600000);
          break;
        case 'days':
          reminderTime = new Date(eventTime.getTime() - reminder.timing.value * 86400000);
          break;
        case 'weeks':
          reminderTime = new Date(eventTime.getTime() - reminder.timing.value * 604800000);
          break;
      }

      if (now >= reminderTime) {
        // Send reminder logic here
        reminder.sent = true;
        reminder.sentAt = now;
      }
    }
  }
};

const CalendarEvent = mongoose.model('CalendarEvent', calendarEventSchema);

module.exports = CalendarEvent;