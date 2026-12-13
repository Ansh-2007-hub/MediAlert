const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useState } from 'react';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Smile, Meh, Frown, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export default function MoodTracker() {
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    mood: 'good',
    energy_level: 5,
    stress_level: 5,
    sleep_hours: 7,
    notes: ''
  });
  const queryClient = useQueryClient();

  const { data: entries = [] } = useQuery({
    queryKey: ['mood-entries'],
    queryFn: () => db.entities.MoodEntry.list('-date'),
  });

  const createMutation = useMutation({
    mutationFn: (data) => db.entities.MoodEntry.create({
      ...data,
      date: new Date().toISOString()
    }),
    onSuccess: () => {
      queryClient.invalidateQueries(['mood-entries']);
      setShowForm(false);
      setFormData({ mood: 'good', energy_level: 5, stress_level: 5, sleep_hours: 7, notes: '' });
      toast.success('Mood logged');
    },
  });

  const moodOptions = [
    { value: 'excellent', label: 'Excellent', icon: '😄', color: 'bg-green-500' },
    { value: 'good', label: 'Good', icon: '🙂', color: 'bg-blue-500' },
    { value: 'okay', label: 'Okay', icon: '😐', color: 'bg-yellow-500' },
    { value: 'low', label: 'Low', icon: '😔', color: 'bg-orange-500' },
    { value: 'anxious', label: 'Anxious', icon: '😰', color: 'bg-purple-500' },
    { value: 'stressed', label: 'Stressed', icon: '😣', color: 'bg-red-500' }
  ];

  const moodTrend = entries.slice(0, 7).map(e => ({
    date: new Date(e.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    energy: e.energy_level,
    stress: e.stress_level
  })).reverse();

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold">Mood & Wellness</h2>
            <p className="text-sm text-gray-600">Track your mental wellness</p>
          </div>
          <Button onClick={() => setShowForm(!showForm)} className="bg-purple-600">
            <Plus className="w-4 h-4 mr-2" />
            Log Mood
          </Button>
        </div>

        {showForm && (
          <div className="space-y-4 p-4 bg-gray-50 rounded-lg mb-6">
            <div>
              <Label>How are you feeling?</Label>
              <div className="grid grid-cols-3 gap-2 mt-2">
                {moodOptions.map(option => (
                  <button
                    key={option.value}
                    onClick={() => setFormData({ ...formData, mood: option.value })}
                    className={`p-3 rounded-lg border-2 transition-all ${
                      formData.mood === option.value
                        ? `${option.color} text-white border-transparent`
                        : 'bg-white border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="text-2xl mb-1">{option.icon}</div>
                    <div className="text-sm font-medium">{option.label}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Energy Level (1-10)</Label>
                <Input
                  type="number"
                  min="1"
                  max="10"
                  value={formData.energy_level}
                  onChange={(e) => setFormData({ ...formData, energy_level: parseInt(e.target.value) })}
                />
              </div>
              <div>
                <Label>Stress Level (1-10)</Label>
                <Input
                  type="number"
                  min="1"
                  max="10"
                  value={formData.stress_level}
                  onChange={(e) => setFormData({ ...formData, stress_level: parseInt(e.target.value) })}
                />
              </div>
            </div>

            <div>
              <Label>Hours of Sleep</Label>
              <Input
                type="number"
                value={formData.sleep_hours}
                onChange={(e) => setFormData({ ...formData, sleep_hours: parseFloat(e.target.value) })}
              />
            </div>

            <div>
              <Label>Notes</Label>
              <Input
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="What's on your mind?"
              />
            </div>

            <div className="flex gap-2">
              <Button onClick={() => setShowForm(false)} variant="outline" className="flex-1">Cancel</Button>
              <Button onClick={() => createMutation.mutate(formData)} className="flex-1 bg-purple-600">Save</Button>
            </div>
          </div>
        )}

        {moodTrend.length > 0 && (
          <div>
            <h3 className="font-semibold mb-3">7-Day Trend</h3>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={moodTrend}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis domain={[0, 10]} />
                <Tooltip />
                <Line type="monotone" dataKey="energy" stroke="#10b981" strokeWidth={2} name="Energy" />
                <Line type="monotone" dataKey="stress" stroke="#ef4444" strokeWidth={2} name="Stress" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>
    </div>
  );
}