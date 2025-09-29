import React, { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiClient } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Input } from '@/components/ui/Input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import {
  Clock,
  CalendarDays,
  Plus,
  Edit,
  Trash2,
  BookOpen,
  User,
  MapPin,
  AlertCircle,
  CheckCircle,
  Save,
  X
} from 'lucide-react';
import { toast } from '@/hooks/use-toast';

interface TimeSlot {
  id: string;
  day: string;
  startTime: string;
  endTime: string;
  subject: string;
  teacher: string;
  room?: string;
  type: 'lecture' | 'practical' | 'tutorial' | 'exam' | 'break';
}

interface ClassTimetableManagerProps {
  classData: any;
}

const DAYS_OF_WEEK = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday'
];

const LESSON_TYPES = [
  { value: 'lecture', label: 'Lecture', color: 'blue' },
  { value: 'practical', label: 'Practical', color: 'emerald' },
  { value: 'tutorial', label: 'Tutorial', color: 'purple' },
  { value: 'exam', label: 'Exam', color: 'red' },
  { value: 'break', label: 'Break', color: 'gray' }
];

const TIME_SLOTS = [
  '08:00', '08:30', '09:00', '09:30', '10:00', '10:30',
  '11:00', '11:30', '12:00', '12:30', '13:00', '13:30',
  '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00'
];

export const ClassTimetableManager: React.FC<ClassTimetableManagerProps> = ({ classData }) => {
  const queryClient = useQueryClient();
  const [isAddingSlot, setIsAddingSlot] = useState(false);
  const [editingSlot, setEditingSlot] = useState<TimeSlot | null>(null);
  const [selectedDay, setSelectedDay] = useState<string>('');
  const [newSlot, setNewSlot] = useState({
    day: '',
    startTime: '',
    endTime: '',
    subject: '',
    teacher: '',
    room: '',
    type: 'lecture' as const
  });

  // Fetch timetable data
  const { data: timetable = [], isLoading } = useQuery<TimeSlot[]>({
    queryKey: ['class-timetable', classData?.id],
    queryFn: async () => {
      if (!classData?.id) return [];

      // Mock timetable data - in real app, this would be from API
      return [
        {
          id: '1',
          day: 'Monday',
          startTime: '09:00',
          endTime: '09:45',
          subject: 'Mathematics',
          teacher: 'Dr. Smith',
          room: 'Room 101',
          type: 'lecture'
        },
        {
          id: '2',
          day: 'Monday',
          startTime: '10:00',
          endTime: '10:45',
          subject: 'English',
          teacher: 'Ms. Johnson',
          room: 'Room 102',
          type: 'lecture'
        },
        {
          id: '3',
          day: 'Tuesday',
          startTime: '09:00',
          endTime: '09:45',
          subject: 'Science',
          teacher: 'Dr. Brown',
          room: 'Lab A',
          type: 'practical'
        },
        // Add more mock data as needed
      ] as TimeSlot[];
    },
    enabled: !!classData?.id
  });

  // Group timetable by day
  const timetableByDay = useMemo(() => {
    const grouped: Record<string, TimeSlot[]> = {};
    DAYS_OF_WEEK.forEach(day => {
      grouped[day] = timetable.filter(slot => slot.day === day)
        .sort((a, b) => a.startTime.localeCompare(b.startTime));
    });
    return grouped;
  }, [timetable]);

  // Add new time slot mutation
  const addSlotMutation = useMutation({
    mutationFn: async (slotData: typeof newSlot) => {
      // Mock API call - in real app, this would be to backend
      const newTimeSlot: TimeSlot = {
        id: Date.now().toString(),
        ...slotData
      };
      return newTimeSlot;
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Time slot added successfully",
      });
      queryClient.invalidateQueries({ queryKey: ['class-timetable'] });
      setIsAddingSlot(false);
      setNewSlot({
        day: '',
        startTime: '',
        endTime: '',
        subject: '',
        teacher: '',
        room: '',
        type: 'lecture'
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to add time slot: " + error.message,
        variant: "destructive",
      });
    }
  });

  // Update time slot mutation
  const updateSlotMutation = useMutation({
    mutationFn: async (slotData: TimeSlot) => {
      // Mock API call
      return slotData;
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Time slot updated successfully",
      });
      queryClient.invalidateQueries({ queryKey: ['class-timetable'] });
      setEditingSlot(null);
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update time slot: " + error.message,
        variant: "destructive",
      });
    }
  });

  // Delete time slot mutation
  const deleteSlotMutation = useMutation({
    mutationFn: async (slotId: string) => {
      // Mock API call
      return slotId;
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Time slot deleted successfully",
      });
      queryClient.invalidateQueries({ queryKey: ['class-timetable'] });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to delete time slot: " + error.message,
        variant: "destructive",
      });
    }
  });

  const handleAddSlot = () => {
    if (!newSlot.day || !newSlot.startTime || !newSlot.endTime || !newSlot.subject || !newSlot.teacher) {
      toast({
        title: "Error",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }
    addSlotMutation.mutate(newSlot);
  };

  const handleUpdateSlot = () => {
    if (editingSlot) {
      updateSlotMutation.mutate(editingSlot);
    }
  };

  const handleDeleteSlot = (slotId: string) => {
    if (confirm('Are you sure you want to delete this time slot?')) {
      deleteSlotMutation.mutate(slotId);
    }
  };

  const getTypeColor = (type: string) => {
    const typeConfig = LESSON_TYPES.find(t => t.value === type);
    return typeConfig?.color || 'gray';
  };

  if (!classData) {
    return (
      <div className="relative">
        <div className="absolute inset-0 bg-white/80 backdrop-blur-glass border border-white/30 rounded-3xl shadow-premium"></div>
        <Card className="relative bg-transparent border-0 shadow-none">
          <CardContent className="p-12 text-center">
            <div className="p-4 rounded-2xl bg-gradient-to-br from-slate-100 to-gray-100 border border-slate-200/50 inline-flex mb-6">
              <CalendarDays className="h-12 w-12 text-slate-400" />
            </div>
            <h3 className="text-xl font-semibold text-slate-800 mb-2">Select a Class</h3>
            <p className="text-slate-600 max-w-md mx-auto">
              Choose a class to manage its timetable and schedule
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="relative">
        <div className="absolute inset-0 bg-white/80 backdrop-blur-glass border border-white/30 rounded-3xl shadow-premium"></div>
        <div className="absolute inset-0 bg-gradient-to-r from-blue-500/8 via-indigo-500/8 to-purple-500/8 rounded-3xl pointer-events-none"></div>

        <Card className="relative bg-transparent border-0 shadow-none">
          <CardHeader className="p-8">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="p-3 rounded-2xl bg-gradient-to-br from-blue-100 to-indigo-100 border border-blue-200/50 shadow-premium">
                  <CalendarDays className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <CardTitle className="text-2xl font-bold bg-gradient-to-r from-slate-900 via-blue-800 to-indigo-900 bg-clip-text text-transparent">
                    Class Timetable - {classData.class_name}
                  </CardTitle>
                  <p className="text-lg text-slate-600 font-medium">Weekly schedule management</p>
                </div>
              </div>

              <Dialog open={isAddingSlot} onOpenChange={setIsAddingSlot}>
                <DialogTrigger asChild>
                  <Button className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold px-6 rounded-xl shadow-premium hover:shadow-glow-blue hover:scale-105 transition-all duration-normal border-0">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Time Slot
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-white/95 backdrop-blur-glass border-white/20 rounded-2xl">
                  <DialogHeader>
                    <DialogTitle className="text-xl font-semibold text-slate-800 flex items-center gap-2">
                      <Plus className="h-5 w-5 text-blue-600" />
                      Add New Time Slot
                    </DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 mt-6">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm font-medium text-slate-700">Day</Label>
                        <Select value={newSlot.day} onValueChange={(value) => setNewSlot({...newSlot, day: value})}>
                          <SelectTrigger className="mt-1 bg-white/50 border-white/20">
                            <SelectValue placeholder="Select day" />
                          </SelectTrigger>
                          <SelectContent>
                            {DAYS_OF_WEEK.map(day => (
                              <SelectItem key={day} value={day}>{day}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-slate-700">Type</Label>
                        <Select value={newSlot.type} onValueChange={(value: any) => setNewSlot({...newSlot, type: value})}>
                          <SelectTrigger className="mt-1 bg-white/50 border-white/20">
                            <SelectValue placeholder="Select type" />
                          </SelectTrigger>
                          <SelectContent>
                            {LESSON_TYPES.map(type => (
                              <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-sm font-medium text-slate-700">Start Time</Label>
                        <Select value={newSlot.startTime} onValueChange={(value) => setNewSlot({...newSlot, startTime: value})}>
                          <SelectTrigger className="mt-1 bg-white/50 border-white/20">
                            <SelectValue placeholder="Start time" />
                          </SelectTrigger>
                          <SelectContent>
                            {TIME_SLOTS.map(time => (
                              <SelectItem key={time} value={time}>{time}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label className="text-sm font-medium text-slate-700">End Time</Label>
                        <Select value={newSlot.endTime} onValueChange={(value) => setNewSlot({...newSlot, endTime: value})}>
                          <SelectTrigger className="mt-1 bg-white/50 border-white/20">
                            <SelectValue placeholder="End time" />
                          </SelectTrigger>
                          <SelectContent>
                            {TIME_SLOTS.map(time => (
                              <SelectItem key={time} value={time}>{time}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div>
                      <Label className="text-sm font-medium text-slate-700">Subject</Label>
                      <Input
                        value={newSlot.subject}
                        onChange={(e) => setNewSlot({...newSlot, subject: e.target.value})}
                        placeholder="Enter subject name"
                        className="mt-1 bg-white/50 border-white/20"
                      />
                    </div>

                    <div>
                      <Label className="text-sm font-medium text-slate-700">Teacher</Label>
                      <Input
                        value={newSlot.teacher}
                        onChange={(e) => setNewSlot({...newSlot, teacher: e.target.value})}
                        placeholder="Enter teacher name"
                        className="mt-1 bg-white/50 border-white/20"
                      />
                    </div>

                    <div>
                      <Label className="text-sm font-medium text-slate-700">Room (Optional)</Label>
                      <Input
                        value={newSlot.room}
                        onChange={(e) => setNewSlot({...newSlot, room: e.target.value})}
                        placeholder="Enter room number"
                        className="mt-1 bg-white/50 border-white/20"
                      />
                    </div>

                    <div className="flex gap-3 pt-4">
                      <Button
                        onClick={handleAddSlot}
                        disabled={addSlotMutation.isPending}
                        className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold"
                      >
                        {addSlotMutation.isPending ? 'Adding...' : 'Add Time Slot'}
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => setIsAddingSlot(false)}
                        className="border-slate-300 text-slate-700"
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>
        </Card>
      </div>

      {/* Timetable Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
        {DAYS_OF_WEEK.map((day, dayIndex) => (
          <div
            key={day}
            className="group relative animate-fade-in-up"
            style={{
              animationDelay: `${dayIndex * 100}ms`,
              animationFillMode: 'both'
            }}
          >
            <div className="absolute inset-0 bg-white/60 backdrop-blur-sm border border-white/40 rounded-2xl shadow-premium group-hover:shadow-glow-subtle transition-all duration-normal"></div>
            <div className="absolute inset-0 bg-gradient-to-br from-blue-50/80 to-indigo-50/60 rounded-2xl pointer-events-none"></div>

            <Card className="relative bg-transparent border-0 shadow-none">
              <CardHeader className="p-4">
                <CardTitle className="flex items-center justify-between">
                  <span className="text-lg font-bold text-slate-900">{day}</span>
                  <Badge className="bg-blue-100 text-blue-700 border-blue-200">
                    {timetableByDay[day]?.length || 0} slots
                  </Badge>
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 pb-4">
                <div className="space-y-3">
                  {timetableByDay[day]?.length === 0 ? (
                    <div className="text-center py-8">
                      <div className="p-3 rounded-xl bg-gradient-to-br from-slate-100 to-gray-100 border border-slate-200/50 inline-flex mb-3">
                        <Clock className="h-6 w-6 text-slate-400" />
                      </div>
                      <p className="text-slate-600 text-sm font-medium">No classes scheduled</p>
                    </div>
                  ) : (
                    timetableByDay[day]?.map((slot, index) => (
                      <div
                        key={slot.id}
                        className="p-3 bg-white/40 backdrop-blur-sm border border-white/30 rounded-xl hover:bg-white/60 transition-all duration-normal animate-fade-in-up"
                        style={{
                          animationDelay: `${(dayIndex * 100) + (index * 50)}ms`,
                          animationFillMode: 'both'
                        }}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <div className={`w-2 h-2 bg-${getTypeColor(slot.type)}-500 rounded-full`}></div>
                            <span className="text-sm font-bold text-slate-900">
                              {slot.startTime} - {slot.endTime}
                            </span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => setEditingSlot(slot)}
                              className="h-6 w-6 p-0 hover:bg-blue-100 hover:text-blue-600"
                            >
                              <Edit className="h-3 w-3" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteSlot(slot.id)}
                              className="h-6 w-6 p-0 hover:bg-red-100 hover:text-red-600"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <BookOpen className="h-3 w-3 text-slate-600" />
                            <span className="text-sm font-semibold text-slate-900">{slot.subject}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <User className="h-3 w-3 text-slate-600" />
                            <span className="text-xs text-slate-600">{slot.teacher}</span>
                          </div>
                          {slot.room && (
                            <div className="flex items-center gap-2">
                              <MapPin className="h-3 w-3 text-slate-600" />
                              <span className="text-xs text-slate-600">{slot.room}</span>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-between mt-2">
                          <Badge className={`bg-${getTypeColor(slot.type)}-100 text-${getTypeColor(slot.type)}-700 border-${getTypeColor(slot.type)}-200 text-xs`}>
                            {LESSON_TYPES.find(t => t.value === slot.type)?.label || slot.type}
                          </Badge>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        ))}
      </div>

      {/* Edit Dialog */}
      <Dialog open={!!editingSlot} onOpenChange={() => setEditingSlot(null)}>
        <DialogContent className="bg-white/95 backdrop-blur-glass border-white/20 rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold text-slate-800 flex items-center gap-2">
              <Edit className="h-5 w-5 text-blue-600" />
              Edit Time Slot
            </DialogTitle>
          </DialogHeader>
          {editingSlot && (
            <div className="space-y-4 mt-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-slate-700">Day</Label>
                  <Select value={editingSlot.day} onValueChange={(value) => setEditingSlot({...editingSlot, day: value})}>
                    <SelectTrigger className="mt-1 bg-white/50 border-white/20">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DAYS_OF_WEEK.map(day => (
                        <SelectItem key={day} value={day}>{day}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-sm font-medium text-slate-700">Type</Label>
                  <Select value={editingSlot.type} onValueChange={(value: any) => setEditingSlot({...editingSlot, type: value})}>
                    <SelectTrigger className="mt-1 bg-white/50 border-white/20">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {LESSON_TYPES.map(type => (
                        <SelectItem key={type.value} value={type.value}>{type.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-slate-700">Start Time</Label>
                  <Select value={editingSlot.startTime} onValueChange={(value) => setEditingSlot({...editingSlot, startTime: value})}>
                    <SelectTrigger className="mt-1 bg-white/50 border-white/20">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TIME_SLOTS.map(time => (
                        <SelectItem key={time} value={time}>{time}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-sm font-medium text-slate-700">End Time</Label>
                  <Select value={editingSlot.endTime} onValueChange={(value) => setEditingSlot({...editingSlot, endTime: value})}>
                    <SelectTrigger className="mt-1 bg-white/50 border-white/20">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TIME_SLOTS.map(time => (
                        <SelectItem key={time} value={time}>{time}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium text-slate-700">Subject</Label>
                <Input
                  value={editingSlot.subject}
                  onChange={(e) => setEditingSlot({...editingSlot, subject: e.target.value})}
                  className="mt-1 bg-white/50 border-white/20"
                />
              </div>

              <div>
                <Label className="text-sm font-medium text-slate-700">Teacher</Label>
                <Input
                  value={editingSlot.teacher}
                  onChange={(e) => setEditingSlot({...editingSlot, teacher: e.target.value})}
                  className="mt-1 bg-white/50 border-white/20"
                />
              </div>

              <div>
                <Label className="text-sm font-medium text-slate-700">Room</Label>
                <Input
                  value={editingSlot.room || ''}
                  onChange={(e) => setEditingSlot({...editingSlot, room: e.target.value})}
                  className="mt-1 bg-white/50 border-white/20"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  onClick={handleUpdateSlot}
                  disabled={updateSlotMutation.isPending}
                  className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold"
                >
                  {updateSlotMutation.isPending ? 'Updating...' : 'Update Time Slot'}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setEditingSlot(null)}
                  className="border-slate-300 text-slate-700"
                >
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ClassTimetableManager;