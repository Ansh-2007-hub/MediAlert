const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useState } from 'react';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Calendar, Plus, Clock, MapPin } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function FamilyCalendar({ familyMembers }) {
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    event_type: 'appointment',
    event_date: '',
    family_member_ids: [],
    location: '',
    notes: ''
  });

  const queryClient = useQueryClient();

  const { data: events = [] } = useQuery({
    queryKey: ['family-events'],
    queryFn: () => db.entities.FamilyEvent.list('-event_date'),
  });

  const createMutation = useMutation({
    mutationFn: (data) => db.entities.FamilyEvent.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['family-events']);
      setShowForm(false);
      setFormData({
        title: '',
        event_type: 'appointment',
        event_date: '',
        family_member_ids: [],
        location: '',
        notes: ''
      });
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    createMutation.mutate(formData);
  };

  const upcomingEvents = events.filter(e => new Date(e.event_date) >= new Date());

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold flex items-center gap-2">
          <Calendar className="w-5 h-5" />
          Family Calendar
        </h2>
        <Button onClick={() => setShowForm(!showForm)} size="sm">
          <Plus className="w-4 h-4 mr-1" />
          Add Event
        </Button>
      </div>

      {showForm && (
        <Card className="p-4">
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <Label className="text-sm">Title *</Label>
              <Input
                value={formData.title}
                onChange={(e) => setFormData({...formData, title: e.target.value})}
                required
                className="text-sm"
              />
            </div>

            <div>
              <Label className="text-sm">Type *</Label>
              <Select value={formData.event_type} onValueChange={(val) => setFormData({...formData, event_type: val})}>
                <SelectTrigger className="text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="appointment">Doctor Appointment</SelectItem>
                  <SelectItem value="medication_reminder">Medication Reminder</SelectItem>
                  <SelectItem value="test">Medical Test</SelectItem>
                  <SelectItem value="checkup">Health Checkup</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="text-sm">Date & Time *</Label>
              <Input
                type="datetime-local"
                value={formData.event_date}
                onChange={(e) => setFormData({...formData, event_date: e.target.value})}
                required
                className="text-sm"
              />
            </div>

            <div>
              <Label className="text-sm">Location</Label>
              <Input
                value={formData.location}
                onChange={(e) => setFormData({...formData, location: e.target.value})}
                className="text-sm"
              />
            </div>

            <div>
              <Label className="text-sm">Notes</Label>
              <Textarea
                value={formData.notes}
                onChange={(e) => setFormData({...formData, notes: e.target.value})}
                rows={2}
                className="text-sm"
              />
            </div>

            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)} size="sm" className="flex-1">
                Cancel
              </Button>
              <Button type="submit" size="sm" className="flex-1 bg-purple-600">
                Add Event
              </Button>
            </div>
          </form>
        </Card>
      )}

      <div className="space-y-2">
        {upcomingEvents.map((event) => (
          <Card key={event.id} className="p-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-semibold text-sm">{event.title}</h3>
                <div className="flex items-center gap-3 mt-2 text-xs text-gray-600">
                  <div className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {new Date(event.event_date).toLocaleString()}
                  </div>
                  {event.location && (
                    <div className="flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {event.location}
                    </div>
                  )}
                </div>
                {event.notes && <p className="text-xs text-gray-600 mt-2">{event.notes}</p>}
              </div>
              <span className="text-xs px-2 py-1 bg-purple-100 text-purple-700 rounded">
                {event.event_type.replace('_', ' ')}
              </span>
            </div>
          </Card>
        ))}

        {upcomingEvents.length === 0 && (
          <div className="text-center py-8 text-gray-500 text-sm">
            No upcoming events
          </div>
        )}
      </div>
    </div>
  );
}