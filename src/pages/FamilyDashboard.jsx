const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useState } from 'react';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Users, Plus, Pill, Activity, Target, TrendingUp, Eye, EyeOff } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import EmergencyTab from '../components/family/EmergencyTab';

export default function FamilyDashboard() {
  const [showAddForm, setShowAddForm] = useState(false);
  const [selectedMember, setSelectedMember] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    relationship: '',
    age: '',
    privacy_level: 'full',
    can_view_medications: true,
    can_view_vitals: true,
    can_view_goals: true
  });

  const queryClient = useQueryClient();

  const { data: familyProfiles = [] } = useQuery({
    queryKey: ['family-profiles'],
    queryFn: () => db.entities.FamilyProfile.list(),
  });

  const { data: allMedications = [] } = useQuery({
    queryKey: ['all-medications'],
    queryFn: () => db.entities.Medication.list(),
  });

  const { data: allLogs = [] } = useQuery({
    queryKey: ['all-logs'],
    queryFn: () => db.entities.MedicationLog.list('-taken_at'),
  });

  const { data: allGoals = [] } = useQuery({
    queryKey: ['all-goals'],
    queryFn: () => db.entities.HealthGoal.list(),
  });

  const { data: emergencyContacts = [] } = useQuery({
    queryKey: ['emergency-contacts'],
    queryFn: () => db.entities.EmergencyContact.list(),
  });

  const { data: familyMembers = [] } = useQuery({
    queryKey: ['family-members'],
    queryFn: () => db.entities.FamilyMember.list(),
  });

  const { data: familyGoals = [] } = useQuery({
    queryKey: ['family-goals'],
    queryFn: () => db.entities.FamilyGoal.list(),
  });

  const createMutation = useMutation({
    mutationFn: (data) => db.entities.FamilyProfile.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['family-profiles']);
      setShowAddForm(false);
      setFormData({
        name: '',
        relationship: '',
        age: '',
        privacy_level: 'full',
        can_view_medications: true,
        can_view_vitals: true,
        can_view_goals: true
      });
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => db.entities.FamilyProfile.update(id, data),
    onSuccess: () => queryClient.invalidateQueries(['family-profiles']),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const data = {
      ...formData,
      age: formData.age ? parseInt(formData.age) : undefined
    };
    createMutation.mutate(data);
  };

  const getMemberStats = (memberEmail) => {
    const memberMeds = allMedications.filter(m => m.created_by === memberEmail);
    const memberLogs = allLogs.filter(l => l.created_by === memberEmail);
    const memberGoals = allGoals.filter(g => g.created_by === memberEmail);
    
    const adherenceRate = memberMeds.length > 0 
      ? Math.round((memberLogs.slice(0, 30).length / (memberMeds.length * 30)) * 100) 
      : 0;

    return {
      medications: memberMeds.length,
      adherenceRate,
      activeGoals: memberGoals.filter(g => g.status === 'active').length,
      completedGoals: memberGoals.filter(g => g.status === 'completed').length
    };
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Family Health Dashboard</h1>
            <p className="text-sm text-gray-600 mt-1">Monitor and manage your family's health</p>
          </div>
          <Button onClick={() => setShowAddForm(!showAddForm)} className="bg-purple-600" size="sm">
            <Plus className="w-4 h-4 mr-1" />
            Add Member
          </Button>
        </div>

        <Tabs defaultValue="members" className="w-full">
          <TabsList className="grid w-full grid-cols-2 text-xs">
            <TabsTrigger value="members">Members</TabsTrigger>
            <TabsTrigger value="emergency">Emergency</TabsTrigger>
          </TabsList>

          <TabsContent value="members" className="space-y-4">
            {showAddForm && (
              <Card className="p-6">
                <h2 className="text-base font-semibold mb-4">Add Family Member</h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid md:grid-cols-3 gap-4">
                <div>
                  <Label>Name *</Label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({...formData, name: e.target.value})}
                    required
                  />
                </div>
                <div>
                  <Label>Relationship *</Label>
                  <Input
                    value={formData.relationship}
                    onChange={(e) => setFormData({...formData, relationship: e.target.value})}
                    placeholder="e.g., Spouse, Child"
                    required
                  />
                </div>
                <div>
                  <Label>Age</Label>
                  <Input
                    type="number"
                    value={formData.age}
                    onChange={(e) => setFormData({...formData, age: e.target.value})}
                  />
                </div>
              </div>

              <div>
                <Label>Privacy Level</Label>
                <Select value={formData.privacy_level} onValueChange={(val) => setFormData({...formData, privacy_level: val})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="full">Full Access</SelectItem>
                    <SelectItem value="limited">Limited Access</SelectItem>
                    <SelectItem value="minimal">Minimal Access</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label>View Medications</Label>
                  <Switch checked={formData.can_view_medications} onCheckedChange={(val) => setFormData({...formData, can_view_medications: val})} />
                </div>
                <div className="flex items-center justify-between">
                  <Label>View Health Vitals</Label>
                  <Switch checked={formData.can_view_vitals} onCheckedChange={(val) => setFormData({...formData, can_view_vitals: val})} />
                </div>
                <div className="flex items-center justify-between">
                  <Label>View Health Goals</Label>
                  <Switch checked={formData.can_view_goals} onCheckedChange={(val) => setFormData({...formData, can_view_goals: val})} />
                </div>
              </div>

              <div className="flex gap-3">
                <Button type="button" variant="outline" onClick={() => setShowAddForm(false)} className="flex-1" size="sm">
                  Cancel
                </Button>
                <Button type="submit" className="flex-1 bg-purple-600" size="sm">
                  Add Member
                </Button>
              </div>
            </form>
          </Card>
            )}

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {familyProfiles.map((member) => {
            const stats = member.linked_user_email ? getMemberStats(member.linked_user_email) : null;
            
            return (
              <Card key={member.id} className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                      <Users className="w-6 h-6 text-purple-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-base">{member.name}</h3>
                      <p className="text-xs text-gray-600">{member.relationship}</p>
                      {member.age && <p className="text-xs text-gray-500">{member.age} years old</p>}
                    </div>
                  </div>
                </div>

                {stats && (
                  <div className="space-y-3 mb-4">
                    {member.can_view_medications && (
                      <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                        <div className="flex items-center gap-2">
                          <Pill className="w-4 h-4 text-blue-600" />
                          <span className="text-sm">Medications</span>
                        </div>
                        <span className="font-semibold">{stats.medications}</span>
                      </div>
                    )}

                    {member.can_view_medications && (
                      <div className="flex items-center justify-between p-3 bg-green-50 rounded-lg">
                        <div className="flex items-center gap-2">
                          <Activity className="w-4 h-4 text-green-600" />
                          <span className="text-sm">Adherence</span>
                        </div>
                        <span className="font-semibold">{stats.adherenceRate}%</span>
                      </div>
                    )}

                    {member.can_view_goals && (
                      <div className="flex items-center justify-between p-3 bg-purple-50 rounded-lg">
                        <div className="flex items-center gap-2">
                          <Target className="w-4 h-4 text-purple-600" />
                          <span className="text-sm">Active Goals</span>
                        </div>
                        <span className="font-semibold">{stats.activeGoals}</span>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-2 text-xs text-gray-500">
                  {member.privacy_level === 'full' ? (
                    <><Eye className="w-3 h-3" /> Full Access</>
                  ) : member.privacy_level === 'limited' ? (
                    <><EyeOff className="w-3 h-3" /> Limited Access</>
                  ) : (
                    <><EyeOff className="w-3 h-3" /> Minimal Access</>
                  )}
                </div>
              </Card>
            );
          })}
            </div>

            {familyProfiles.length === 0 && !showAddForm && (
              <div className="text-center py-12">
                <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-sm text-gray-500 mb-4">No family members added yet</p>
                <Button onClick={() => setShowAddForm(true)} className="bg-purple-600" size="sm">
                  <Plus className="w-4 h-4 mr-1" />
                  Add First Member
                </Button>
              </div>
            )}
          </TabsContent>

          <TabsContent value="emergency">
            <EmergencyTab emergencyContacts={emergencyContacts} familyMembers={familyMembers} />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}