const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useState } from 'react';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Activity, Heart, Droplet, Smile, Plus, TrendingUp } from 'lucide-react';

export default function HealthTracking() {
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    date: new Date().toISOString(),
    blood_pressure_systolic: '',
    blood_pressure_diastolic: '',
    heart_rate: '',
    glucose_level: '',
    mood: 'okay',
    notes: ''
  });
  const [timeRange, setTimeRange] = useState('7');

  const queryClient = useQueryClient();

  const { data: vitals = [] } = useQuery({
    queryKey: ['health-vitals'],
    queryFn: () => db.entities.HealthVital.list('-date'),
  });

  const createMutation = useMutation({
    mutationFn: (data) => db.entities.HealthVital.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['health-vitals']);
      setShowForm(false);
      setFormData({
        date: new Date().toISOString(),
        blood_pressure_systolic: '',
        blood_pressure_diastolic: '',
        heart_rate: '',
        glucose_level: '',
        mood: 'okay',
        notes: ''
      });
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const cleanData = {};
    Object.keys(formData).forEach(key => {
      if (formData[key] !== '' && formData[key] !== null && formData[key] !== undefined) {
        cleanData[key] = key.includes('_systolic') || key.includes('_diastolic') || key === 'heart_rate' || key === 'glucose_level' 
          ? parseFloat(formData[key]) 
          : formData[key];
      }
    });
    createMutation.mutate(cleanData);
  };

  // Filter vitals by time range
  const getFilteredVitals = () => {
    const daysAgo = parseInt(timeRange);
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysAgo);
    return vitals.filter(v => new Date(v.date) >= cutoffDate).reverse();
  };

  const filteredVitals = getFilteredVitals();

  // Prepare chart data
  const chartData = filteredVitals.map(v => ({
    date: new Date(v.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    bp_sys: v.blood_pressure_systolic,
    bp_dia: v.blood_pressure_diastolic,
    heart_rate: v.heart_rate,
    glucose: v.glucose_level,
  }));

  const moodEmoji = {
    excellent: '😄',
    good: '🙂',
    okay: '😐',
    bad: '😟',
    terrible: '😢'
  };

  const moodColor = {
    excellent: 'bg-green-100 text-green-800',
    good: 'bg-blue-100 text-blue-800',
    okay: 'bg-yellow-100 text-yellow-800',
    bad: 'bg-orange-100 text-orange-800',
    terrible: 'bg-red-100 text-red-800'
  };

  // Calculate averages
  const getAverages = () => {
    if (filteredVitals.length === 0) return null;
    
    const vitalsWithBP = filteredVitals.filter(v => v.blood_pressure_systolic);
    const vitalsWithHR = filteredVitals.filter(v => v.heart_rate);
    const vitalsWithGlucose = filteredVitals.filter(v => v.glucose_level);

    return {
      bp_sys: vitalsWithBP.length > 0 ? Math.round(vitalsWithBP.reduce((sum, v) => sum + v.blood_pressure_systolic, 0) / vitalsWithBP.length) : null,
      bp_dia: vitalsWithBP.length > 0 ? Math.round(vitalsWithBP.reduce((sum, v) => sum + v.blood_pressure_diastolic, 0) / vitalsWithBP.length) : null,
      heart_rate: vitalsWithHR.length > 0 ? Math.round(vitalsWithHR.reduce((sum, v) => sum + v.heart_rate, 0) / vitalsWithHR.length) : null,
      glucose: vitalsWithGlucose.length > 0 ? Math.round(vitalsWithGlucose.reduce((sum, v) => sum + v.glucose_level, 0) / vitalsWithGlucose.length) : null
    };
  };

  const averages = getAverages();

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 to-blue-50 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Health Tracking</h1>
            <p className="text-gray-600 mt-1">Monitor your vitals and mood</p>
          </div>
          <Button onClick={() => setShowForm(!showForm)} className="bg-cyan-500 hover:bg-cyan-600">
            <Plus className="w-5 h-5 mr-2" />
            Log Vitals
          </Button>
        </div>

        {showForm && (
          <Card className="p-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Date & Time</Label>
                  <Input
                    type="datetime-local"
                    value={formData.date.slice(0, 16)}
                    onChange={(e) => setFormData({ ...formData, date: new Date(e.target.value).toISOString() })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Mood</Label>
                  <Select value={formData.mood} onValueChange={(value) => setFormData({ ...formData, mood: value })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="excellent">😄 Excellent</SelectItem>
                      <SelectItem value="good">🙂 Good</SelectItem>
                      <SelectItem value="okay">😐 Okay</SelectItem>
                      <SelectItem value="bad">😟 Bad</SelectItem>
                      <SelectItem value="terrible">😢 Terrible</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Blood Pressure - Systolic (mmHg)</Label>
                  <Input
                    type="number"
                    value={formData.blood_pressure_systolic}
                    onChange={(e) => setFormData({ ...formData, blood_pressure_systolic: e.target.value })}
                    placeholder="120"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Blood Pressure - Diastolic (mmHg)</Label>
                  <Input
                    type="number"
                    value={formData.blood_pressure_diastolic}
                    onChange={(e) => setFormData({ ...formData, blood_pressure_diastolic: e.target.value })}
                    placeholder="80"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Heart Rate (bpm)</Label>
                  <Input
                    type="number"
                    value={formData.heart_rate}
                    onChange={(e) => setFormData({ ...formData, heart_rate: e.target.value })}
                    placeholder="70"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Glucose Level (mg/dL)</Label>
                  <Input
                    type="number"
                    value={formData.glucose_level}
                    onChange={(e) => setFormData({ ...formData, glucose_level: e.target.value })}
                    placeholder="100"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Any additional notes..."
                  rows={3}
                />
              </div>

              <div className="flex gap-3">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)} className="flex-1">
                  Cancel
                </Button>
                <Button type="submit" className="flex-1 bg-cyan-500 hover:bg-cyan-600">
                  Save
                </Button>
              </div>
            </form>
          </Card>
        )}

        {/* Average Stats */}
        {averages && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {averages.bp_sys && (
              <Card className="p-4 bg-red-50 border-red-100">
                <div className="flex items-center gap-2 mb-2">
                  <Activity className="w-5 h-5 text-red-600" />
                  <h3 className="text-sm font-medium">Avg Blood Pressure</h3>
                </div>
                <div className="text-2xl font-bold text-red-600">{averages.bp_sys}/{averages.bp_dia}</div>
                <p className="text-xs text-gray-600 mt-1">mmHg</p>
              </Card>
            )}
            {averages.heart_rate && (
              <Card className="p-4 bg-pink-50 border-pink-100">
                <div className="flex items-center gap-2 mb-2">
                  <Heart className="w-5 h-5 text-pink-600" />
                  <h3 className="text-sm font-medium">Avg Heart Rate</h3>
                </div>
                <div className="text-2xl font-bold text-pink-600">{averages.heart_rate}</div>
                <p className="text-xs text-gray-600 mt-1">bpm</p>
              </Card>
            )}
            {averages.glucose && (
              <Card className="p-4 bg-purple-50 border-purple-100">
                <div className="flex items-center gap-2 mb-2">
                  <Droplet className="w-5 h-5 text-purple-600" />
                  <h3 className="text-sm font-medium">Avg Glucose</h3>
                </div>
                <div className="text-2xl font-bold text-purple-600">{averages.glucose}</div>
                <p className="text-xs text-gray-600 mt-1">mg/dL</p>
              </Card>
            )}
          </div>
        )}

        {/* Time Range Selector */}
        <div className="flex items-center gap-4">
          <Label>Time Range:</Label>
          <Select value={timeRange} onValueChange={setTimeRange}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">Last 7 days</SelectItem>
              <SelectItem value="14">Last 14 days</SelectItem>
              <SelectItem value="30">Last 30 days</SelectItem>
              <SelectItem value="90">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Charts */}
        {chartData.length > 0 && (
          <>
            {chartData.some(d => d.bp_sys || d.bp_dia) && (
              <Card className="p-6">
                <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                  <Activity className="w-5 h-5 text-red-600" />
                  Blood Pressure Trend
                </h2>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="bp_sys" stroke="#ef4444" strokeWidth={2} name="Systolic" />
                    <Line type="monotone" dataKey="bp_dia" stroke="#f97316" strokeWidth={2} name="Diastolic" />
                  </LineChart>
                </ResponsiveContainer>
              </Card>
            )}

            {chartData.some(d => d.heart_rate) && (
              <Card className="p-6">
                <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                  <Heart className="w-5 h-5 text-pink-600" />
                  Heart Rate Trend
                </h2>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="heart_rate" stroke="#ec4899" strokeWidth={2} name="Heart Rate (bpm)" />
                  </LineChart>
                </ResponsiveContainer>
              </Card>
            )}

            {chartData.some(d => d.glucose) && (
              <Card className="p-6">
                <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                  <Droplet className="w-5 h-5 text-purple-600" />
                  Glucose Level Trend
                </h2>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" />
                    <YAxis />
                    <Tooltip />
                    <Legend />
                    <Line type="monotone" dataKey="glucose" stroke="#8b5cf6" strokeWidth={2} name="Glucose (mg/dL)" />
                  </LineChart>
                </ResponsiveContainer>
              </Card>
            )}
          </>
        )}

        {/* Recent Logs */}
        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4">Recent Logs</h2>
          {filteredVitals.length === 0 ? (
            <p className="text-center text-gray-500 py-8">No vitals logged yet. Start tracking your health!</p>
          ) : (
            <div className="space-y-3">
              {filteredVitals.map((vital) => (
                <div key={vital.id} className="p-4 bg-gray-50 rounded-lg">
                  <div className="flex justify-between items-start mb-2">
                    <div className="flex items-center gap-2">
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${moodColor[vital.mood]}`}>
                        {moodEmoji[vital.mood]} {vital.mood}
                      </span>
                    </div>
                    <span className="text-sm text-gray-500">{new Date(vital.date).toLocaleString()}</span>
                  </div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-3">
                    {vital.blood_pressure_systolic && (
                      <div className="text-sm">
                        <span className="text-gray-600">BP:</span>
                        <span className="font-semibold ml-1">{vital.blood_pressure_systolic}/{vital.blood_pressure_diastolic}</span>
                      </div>
                    )}
                    {vital.heart_rate && (
                      <div className="text-sm">
                        <span className="text-gray-600">HR:</span>
                        <span className="font-semibold ml-1">{vital.heart_rate} bpm</span>
                      </div>
                    )}
                    {vital.glucose_level && (
                      <div className="text-sm">
                        <span className="text-gray-600">Glucose:</span>
                        <span className="font-semibold ml-1">{vital.glucose_level} mg/dL</span>
                      </div>
                    )}
                  </div>
                  {vital.notes && (
                    <p className="text-sm text-gray-600 mt-2 italic">{vital.notes}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}