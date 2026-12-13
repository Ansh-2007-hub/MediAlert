const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useState } from 'react';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Target, Plus, CheckCircle } from 'lucide-react';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Progress } from "@/components/ui/progress";

export default function FamilyGoalsTab({ familyProfiles, familyGoals }) {
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    family_member_id: '',
    goal_type: 'adherence',
    title: '',
    description: '',
    target_value: '',
    target_date: '',
    consent_given: false
  });

  const queryClient = useQueryClient();

  const createGoal = useMutation({
    mutationFn: (data) => db.entities.FamilyGoal.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['family-goals']);
      setShowForm(false);
      setFormData({ family_member_id: '', goal_type: 'adherence', title: '', description: '', target_value: '', target_date: '', consent_given: false });
    },
  });

  const updateGoal = useMutation({
    mutationFn: ({ id, data }) => db.entities.FamilyGoal.update(id, data),
    onSuccess: () => queryClient.invalidateQueries(['family-goals']),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-semibold">Family Health Goals</h3>
        <Button onClick={() => setShowForm(!showForm)} size="sm">
          <Plus className="w-3 h-3 mr-1" />
          Set Goal
        </Button>
      </div>

      {showForm && (
        <Card className="p-4">
          <form onSubmit={(e) => { e.preventDefault(); createGoal.mutate(formData); }} className="space-y-3">
            <div>
              <Label className="text-xs">Family Member *</Label>
              <Select value={formData.family_member_id} onValueChange={(val) => setFormData({...formData, family_member_id: val})}>
                <SelectTrigger className="text-sm">
                  <SelectValue placeholder="Select member" />
                </SelectTrigger>
                <SelectContent>
                  {familyProfiles.map(member => (
                    <SelectItem key={member.id} value={member.id}>{member.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="text-xs">Type *</Label>
                <Select value={formData.goal_type} onValueChange={(val) => setFormData({...formData, goal_type: val})}>
                  <SelectTrigger className="text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="adherence">Medication Adherence</SelectItem>
                    <SelectItem value="vitals">Health Vitals</SelectItem>
                    <SelectItem value="exercise">Exercise</SelectItem>
                    <SelectItem value="weight">Weight Management</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Target Date *</Label>
                <Input type="date" value={formData.target_date} onChange={(e) => setFormData({...formData, target_date: e.target.value})} required className="text-sm" />
              </div>
            </div>

            <div>
              <Label className="text-xs">Goal Title *</Label>
              <Input value={formData.title} onChange={(e) => setFormData({...formData, title: e.target.value})} required className="text-sm" />
            </div>

            <div>
              <Label className="text-xs">Target Value *</Label>
              <Input type="number" value={formData.target_value} onChange={(e) => setFormData({...formData, target_value: e.target.value})} required className="text-sm" />
            </div>

            <div>
              <Label className="text-xs">Description</Label>
              <Textarea value={formData.description} onChange={(e) => setFormData({...formData, description: e.target.value})} rows={2} className="text-sm" />
            </div>

            <div className="flex gap-2">
              <Button type="button" variant="outline" onClick={() => setShowForm(false)} size="sm" className="flex-1">Cancel</Button>
              <Button type="submit" size="sm" className="flex-1">Create Goal</Button>
            </div>
          </form>
        </Card>
      )}

      <div className="space-y-2">
        {familyGoals.map(goal => {
          const member = familyProfiles.find(p => p.id === goal.family_member_id);
          const progress = (goal.current_value / goal.target_value) * 100;
          
          return (
            <Card key={goal.id} className="p-3">
              <div className="flex items-start justify-between mb-2">
                <div className="flex-1">
                  <h4 className="font-semibold text-sm">{goal.title}</h4>
                  <p className="text-xs text-gray-600">{member?.name} • {goal.goal_type}</p>
                </div>
                {goal.status === 'completed' && <CheckCircle className="w-4 h-4 text-green-500" />}
              </div>
              <Progress value={progress} className="h-2 mb-2" />
              <div className="flex justify-between text-xs text-gray-600">
                <span>{goal.current_value} / {goal.target_value}</span>
                <span>{new Date(goal.target_date).toLocaleDateString()}</span>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}