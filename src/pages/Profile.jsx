const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useState, useEffect } from 'react';

import { useQuery } from '@tanstack/react-query';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { User, Upload, Save } from 'lucide-react';
import { toast } from 'sonner';
import BadgeDisplay from '../components/gamification/BadgeDisplay';
import WellnessScore from '../components/gamification/WellnessScore';
import MedicalDocumentUpload from '../components/health/MedicalDocumentUpload';

export default function Profile() {
  const [user, setUser] = useState(null);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({
    full_name: '',
    age: '',
    phone: '',
  });
  const [uploading, setUploading] = useState(false);

  const { data: badges = [] } = useQuery({
    queryKey: ['badges'],
    queryFn: () => db.entities.Badge.list('-earned_date'),
  });

  const { data: logs = [] } = useQuery({
    queryKey: ['medication-logs'],
    queryFn: () => db.entities.MedicationLog.list('-taken_at'),
  });

  const { data: medications = [] } = useQuery({
    queryKey: ['medications'],
    queryFn: () => db.entities.Medication.list(),
  });

  const { data: goals = [] } = useQuery({
    queryKey: ['health-goals'],
    queryFn: () => db.entities.HealthGoal.list(),
  });

  const { data: wellnessScore } = useQuery({
    queryKey: ['wellness-score'],
    queryFn: async () => {
      const scores = await db.entities.WellnessScore.list();
      if (scores.length === 0) {
        return await db.entities.WellnessScore.create({
          total_points: 0,
          current_streak: 0,
          best_streak: 0,
          badges_earned: badges.length,
          goals_completed: goals.filter(g => g.status === 'completed').length,
          level: 1,
          rank: 'Beginner'
        });
      }
      return scores[0];
    },
  });

  const calculateStreak = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    let streak = 0;
    let checkDate = new Date(today);
    
    while (true) {
      const dayLogs = logs.filter(log => {
        const logDate = new Date(log.taken_at);
        logDate.setHours(0, 0, 0, 0);
        return logDate.getTime() === checkDate.getTime();
      });
      if (dayLogs.length === 0) break;
      streak++;
      checkDate.setDate(checkDate.getDate() - 1);
    }
    return streak;
  };

  const adherenceRate = medications.length > 0 
    ? Math.round((logs.slice(0, 30).length / (medications.length * 30)) * 100) 
    : 0;
  const goalsCompleted = goals.filter(g => g.status === 'completed').length;

  useEffect(() => {
    db.auth.me().then(u => {
      setUser(u);
      setFormData({
        full_name: u.full_name || '',
        age: u.age || '',
        phone: u.phone || '',
      });
    });
  }, []);

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const { file_url } = await db.integrations.Core.UploadFile({ file });
      await db.auth.updateMe({ profile_image: file_url });
      const updated = await db.auth.me();
      setUser(updated);
      toast.success('Profile picture updated!');
    } catch (error) {
      toast.error('Failed to upload image');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    try {
      await db.auth.updateMe(formData);
      const updated = await db.auth.me();
      setUser(updated);
      setEditing(false);
      toast.success('Profile updated!');
    } catch (error) {
      toast.error('Failed to update profile');
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  const userInitial = user.full_name?.[0]?.toUpperCase() || user.email?.[0]?.toUpperCase() || 'U';

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 to-blue-50 p-6">
      <div className="max-w-3xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">My Profile</h1>
          <p className="text-gray-600 mt-1">Manage your personal information</p>
        </div>

        <Card className="p-8">
          <div className="flex flex-col items-center mb-8">
            <div className="relative">
              <div className="w-32 h-32 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-4xl overflow-hidden border-4 border-white shadow-xl">
                {user.profile_image ? (
                  <img src={user.profile_image} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  userInitial
                )}
              </div>
              <label className="absolute bottom-0 right-0 bg-blue-600 p-2 rounded-full cursor-pointer hover:bg-blue-700 transition-colors shadow-lg">
                <Upload className="w-4 h-4 text-white" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                  disabled={uploading}
                />
              </label>
            </div>
            {uploading && <p className="text-sm text-gray-500 mt-2">Uploading...</p>}
          </div>

          <div className="space-y-4">
            <div>
              <Label>Full Name</Label>
              <Input
                value={formData.full_name}
                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                disabled={!editing}
              />
            </div>

            <div>
              <Label>Email</Label>
              <Input value={user.email} disabled className="bg-gray-50" />
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <Label>Age</Label>
                <Input
                  type="number"
                  value={formData.age}
                  onChange={(e) => setFormData({ ...formData, age: e.target.value })}
                  disabled={!editing}
                />
              </div>

              <div>
                <Label>Phone</Label>
                <Input
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  disabled={!editing}
                />
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              {editing ? (
                <>
                  <Button onClick={() => setEditing(false)} variant="outline" className="flex-1">
                    Cancel
                  </Button>
                  <Button onClick={handleSave} className="flex-1 bg-blue-600 hover:bg-blue-700">
                    <Save className="w-4 h-4 mr-2" />
                    Save Changes
                  </Button>
                </>
              ) : (
                <Button onClick={() => setEditing(true)} className="w-full bg-blue-600 hover:bg-blue-700">
                  <User className="w-4 h-4 mr-2" />
                  Edit Profile
                </Button>
              )}
            </div>
          </div>
        </Card>

        {/* Wellness Score - Prominent Display */}
        <Card className="p-6 bg-gradient-to-br from-purple-500 to-pink-600 text-white">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-3xl font-bold">Wellness Score</h2>
              <p className="text-sm opacity-90">{wellnessScore?.rank || 'Beginner'} Level</p>
            </div>
            <div className="text-6xl font-bold">{wellnessScore?.total_points || 0}</div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white/20 backdrop-blur-sm rounded-lg p-3">
              <div className="text-xs opacity-90">Badges</div>
              <div className="text-2xl font-bold">{wellnessScore?.badges_earned || 0}</div>
            </div>
            <div className="bg-white/20 backdrop-blur-sm rounded-lg p-3">
              <div className="text-xs opacity-90">Streak</div>
              <div className="text-2xl font-bold">{calculateStreak()}</div>
            </div>
            <div className="bg-white/20 backdrop-blur-sm rounded-lg p-3">
              <div className="text-xs opacity-90">Goals</div>
              <div className="text-2xl font-bold">{wellnessScore?.goals_completed || 0}</div>
            </div>
            <div className="bg-white/20 backdrop-blur-sm rounded-lg p-3">
              <div className="text-xs opacity-90">Level</div>
              <div className="text-2xl font-bold">{wellnessScore?.level || 1}</div>
            </div>
          </div>
        </Card>

        <WellnessScore 
          badges={badges}
          streak={calculateStreak()}
          adherenceRate={adherenceRate}
          goalsCompleted={goalsCompleted}
        />

        {/* Badges Section */}
        <BadgeDisplay badges={badges} />

        {/* Medical Documents Section */}
        <MedicalDocumentUpload />
      </div>
    </div>
  );
}