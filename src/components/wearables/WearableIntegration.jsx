const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useState } from 'react';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Watch, Activity, Heart, Moon, Footprints } from 'lucide-react';
import { toast } from 'sonner';

export default function WearableIntegration() {
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    source: 'manual',
    steps: '',
    heart_rate: '',
    sleep_hours: '',
    sleep_quality: 'good',
    active_minutes: '',
    calories_burned: '',
    distance_km: ''
  });
  const queryClient = useQueryClient();

  const { data: wearableData = [] } = useQuery({
    queryKey: ['wearable-data'],
    queryFn: () => db.entities.WearableData.list('-date'),
  });

  const createMutation = useMutation({
    mutationFn: (data) => db.entities.WearableData.create({
      ...data,
      date: new Date().toISOString()
    }),
    onSuccess: () => {
      queryClient.invalidateQueries(['wearable-data']);
      setShowForm(false);
      setFormData({
        source: 'manual',
        steps: '',
        heart_rate: '',
        sleep_hours: '',
        sleep_quality: 'good',
        active_minutes: '',
        calories_burned: '',
        distance_km: ''
      });
      toast.success('Data added successfully');
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const data = {
      ...formData,
      steps: formData.steps ? parseInt(formData.steps) : undefined,
      heart_rate: formData.heart_rate ? parseInt(formData.heart_rate) : undefined,
      sleep_hours: formData.sleep_hours ? parseFloat(formData.sleep_hours) : undefined,
      active_minutes: formData.active_minutes ? parseInt(formData.active_minutes) : undefined,
      calories_burned: formData.calories_burned ? parseInt(formData.calories_burned) : undefined,
      distance_km: formData.distance_km ? parseFloat(formData.distance_km) : undefined,
    };
    createMutation.mutate(data);
  };

  const todayData = wearableData.find(d => 
    new Date(d.date).toDateString() === new Date().toDateString()
  );

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between mb-2">
            <Footprints className="w-5 h-5 text-blue-600" />
            <span className="text-sm text-gray-600">Steps</span>
          </div>
          <div className="text-2xl font-bold">{todayData?.steps || 0}</div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between mb-2">
            <Heart className="w-5 h-5 text-red-600" />
            <span className="text-sm text-gray-600">Heart Rate</span>
          </div>
          <div className="text-2xl font-bold">{todayData?.heart_rate || '-'} bpm</div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between mb-2">
            <Moon className="w-5 h-5 text-purple-600" />
            <span className="text-sm text-gray-600">Sleep</span>
          </div>
          <div className="text-2xl font-bold">{todayData?.sleep_hours || '-'} hrs</div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between mb-2">
            <Activity className="w-5 h-5 text-green-600" />
            <span className="text-sm text-gray-600">Active</span>
          </div>
          <div className="text-2xl font-bold">{todayData?.active_minutes || 0} min</div>
        </Card>
      </div>

      {!showForm ? (
        <Card className="p-6 text-center">
          <Watch className="w-12 h-12 text-gray-400 mx-auto mb-3" />
          <h3 className="font-semibold mb-2">Wearable Device Integration</h3>
          <p className="text-sm text-gray-600 mb-4">
            Manually add your activity data or connect your wearable device
          </p>
          <Button onClick={() => setShowForm(true)} className="bg-blue-600">
            Add Manual Data
          </Button>
        </Card>
      ) : (
        <Card className="p-6">
          <h3 className="text-xl font-semibold mb-4">Add Today's Activity Data</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label>Steps</Label>
                <Input
                  type="number"
                  value={formData.steps}
                  onChange={(e) => setFormData({...formData, steps: e.target.value})}
                  placeholder="e.g., 8000"
                />
              </div>
              <div>
                <Label>Heart Rate (bpm)</Label>
                <Input
                  type="number"
                  value={formData.heart_rate}
                  onChange={(e) => setFormData({...formData, heart_rate: e.target.value})}
                  placeholder="e.g., 72"
                />
              </div>
              <div>
                <Label>Sleep Hours</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={formData.sleep_hours}
                  onChange={(e) => setFormData({...formData, sleep_hours: e.target.value})}
                  placeholder="e.g., 7.5"
                />
              </div>
              <div>
                <Label>Active Minutes</Label>
                <Input
                  type="number"
                  value={formData.active_minutes}
                  onChange={(e) => setFormData({...formData, active_minutes: e.target.value})}
                  placeholder="e.g., 45"
                />
              </div>
              <div>
                <Label>Calories Burned</Label>
                <Input
                  type="number"
                  value={formData.calories_burned}
                  onChange={(e) => setFormData({...formData, calories_burned: e.target.value})}
                  placeholder="e.g., 2000"
                />
              </div>
              <div>
                <Label>Distance (km)</Label>
                <Input
                  type="number"
                  step="0.1"
                  value={formData.distance_km}
                  onChange={(e) => setFormData({...formData, distance_km: e.target.value})}
                  placeholder="e.g., 5.2"
                />
              </div>
            </div>
            <div className="flex gap-3">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)} className="flex-1">
                Cancel
              </Button>
              <Button type="submit" className="flex-1 bg-blue-600">
                Save Data
              </Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}