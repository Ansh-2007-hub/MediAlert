const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useState, useEffect } from 'react';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Upload, FileText } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, Award, Calendar, Target, AlertCircle } from 'lucide-react';

export default function Reports() {
  const [selectedMonth, setSelectedMonth] = useState(new Date().toISOString().slice(0, 7));
  const [uploadingDoc, setUploadingDoc] = useState(false);
  
  const queryClient = useQueryClient();

  const { data: logs = [] } = useQuery({
    queryKey: ['medication-logs'],
    queryFn: () => db.entities.MedicationLog.list('-taken_at'),
  });

  const { data: medications = [] } = useQuery({
    queryKey: ['medications'],
    queryFn: () => db.entities.Medication.list(),
  });

  const { data: badges = [] } = useQuery({
    queryKey: ['badges'],
    queryFn: () => db.entities.Badge.list('-earned_date'),
  });

  const { data: medicalDocs = [] } = useQuery({
    queryKey: ['medical-documents'],
    queryFn: () => db.entities.MedicalDocument.list('-upload_date'),
  });

  const handleDocUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploadingDoc(true);
    try {
      const { file_url } = await db.integrations.Core.UploadFile({ file });
      
      const aiAnalysis = await db.integrations.Core.InvokeLLM({
        prompt: `Analyze this medical document and extract key health information. Provide a summary.`,
        file_urls: [file_url]
      });

      await db.entities.MedicalDocument.create({
        title: file.name,
        document_type: 'other',
        file_url,
        upload_date: new Date().toISOString(),
        ai_summary: aiAnalysis,
        is_encrypted: true
      });

      queryClient.invalidateQueries(['medical-documents']);
    } catch (error) {
      console.error('Upload failed:', error);
    } finally {
      setUploadingDoc(false);
    }
  };

  // Calculate adherence for selected month
  const calculateMonthlyAdherence = () => {
    const monthLogs = logs.filter(log => log.taken_at.startsWith(selectedMonth));
    const daysInMonth = new Date(selectedMonth.split('-')[0], selectedMonth.split('-')[1], 0).getDate();
    const expectedDoses = medications.length * daysInMonth;
    const takenDoses = monthLogs.length;
    return expectedDoses > 0 ? Math.round((takenDoses / expectedDoses) * 100) : 0;
  };

  // Daily adherence for the month
  const getDailyAdherence = () => {
    const data = [];
    const year = parseInt(selectedMonth.split('-')[0]);
    const month = parseInt(selectedMonth.split('-')[1]);
    const daysInMonth = new Date(year, month, 0).getDate();

    for (let day = 1; day <= daysInMonth; day++) {
      const date = `${selectedMonth}-${String(day).padStart(2, '0')}`;
      const dayLogs = logs.filter(log => log.taken_at.startsWith(date));
      const expected = medications.length;
      const taken = dayLogs.length;
      const adherence = expected > 0 ? Math.round((taken / expected) * 100) : 0;
      
      data.push({
        day,
        adherence,
        taken,
        expected
      });
    }
    return data;
  };

  // Medication-wise adherence
  const getMedicationAdherence = () => {
    return medications.map(med => {
      const medLogs = logs.filter(log => log.medication_id === med.id && log.taken_at.startsWith(selectedMonth));
      const daysInMonth = new Date(selectedMonth.split('-')[0], selectedMonth.split('-')[1], 0).getDate();
      const adherence = daysInMonth > 0 ? Math.round((medLogs.length / daysInMonth) * 100) : 0;
      
      return {
        name: med.name,
        adherence,
        color: med.color
      };
    });
  };

  const overallAdherence = calculateMonthlyAdherence();
  const dailyData = getDailyAdherence();
  const medicationData = getMedicationAdherence();

  // Identify areas for improvement
  const improvements = medicationData
    .filter(m => m.adherence < 80)
    .map(m => ({ name: m.name, adherence: m.adherence }));

  const COLORS = ['#3b82f6', '#ef4444', '#10b981', '#8b5cf6', '#f97316', '#ec4899'];

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 to-blue-50 p-4">
      <div className="max-w-7xl mx-auto space-y-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Reports & Analytics</h1>
          <p className="text-sm text-gray-600 mt-1">Track medication adherence and health data</p>
        </div>

        <Tabs defaultValue="adherence" className="w-full">
          <TabsList className="grid w-full grid-cols-2 text-xs">
            <TabsTrigger value="adherence">Adherence</TabsTrigger>
            <TabsTrigger value="documents">Medical Records</TabsTrigger>
          </TabsList>

          <TabsContent value="adherence" className="space-y-4">
            <div className="flex items-center justify-between">
              <input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
              />
            </div>

        {/* Overall Score Card */}
        <Card className="p-6 bg-gradient-to-r from-blue-500 to-cyan-500 text-white">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-semibold mb-1">Monthly Adherence Score</h2>
              <div className="text-5xl font-bold">{overallAdherence}%</div>
              <p className="text-sm opacity-90 mt-2">
                {overallAdherence >= 90 ? 'Excellent! Keep it up!' : 
                 overallAdherence >= 80 ? 'Good job! Room for improvement.' :
                 overallAdherence >= 70 ? 'Fair. Try to stay consistent.' :
                 'Needs improvement. Stay focused!'}
              </p>
            </div>
            <Target className="w-20 h-20 opacity-30" />
          </div>
        </Card>

        {/* Badges Section */}
        <Card className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <Award className="w-5 h-5 text-yellow-600" />
            <h2 className="text-xl font-semibold">Your Achievements</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {badges.length === 0 ? (
              <p className="text-gray-500 col-span-full">No badges yet. Keep taking your medications to earn badges!</p>
            ) : (
              badges.map((badge) => (
                <div key={badge.id} className="text-center p-4 bg-gradient-to-br from-yellow-50 to-orange-50 rounded-lg border border-yellow-200">
                  <Award className="w-12 h-12 text-yellow-600 mx-auto mb-2" />
                  <h3 className="font-semibold text-sm">{badge.title}</h3>
                  <p className="text-xs text-gray-600 mt-1">{badge.description}</p>
                  <p className="text-xs text-gray-500 mt-2">{new Date(badge.earned_date).toLocaleDateString()}</p>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Daily Adherence Chart */}
        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-blue-600" />
            Daily Adherence
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={dailyData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="day" />
              <YAxis domain={[0, 100]} />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="adherence" stroke="#3b82f6" strokeWidth={2} name="Adherence %" />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        {/* Medication-wise Adherence */}
        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-green-600" />
            Medication Adherence
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={medicationData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis domain={[0, 100]} />
              <Tooltip />
              <Legend />
              <Bar dataKey="adherence" name="Adherence %">
                {medicationData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color || COLORS[index % COLORS.length]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>

        {/* Areas for Improvement */}
        {improvements.length > 0 && (
          <Card className="p-6 bg-orange-50 border-orange-200">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-orange-600" />
              Areas for Improvement
            </h2>
            <div className="space-y-2">
              {improvements.map((item, index) => (
                <div key={index} className="flex justify-between items-center p-3 bg-white rounded-lg">
                  <span className="font-medium">{item.name}</span>
                  <span className="text-orange-600 font-semibold">{item.adherence}% adherence</span>
                </div>
              ))}
            </div>
            <p className="text-sm text-gray-600 mt-4">
              Focus on these medications to improve your overall adherence score.
            </p>
          </Card>
        )}
          </TabsContent>

          <TabsContent value="documents" className="space-y-4">
            <Card className="p-4">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-base font-semibold">Upload Medical Documents</h2>
                <Label htmlFor="doc-upload" className="cursor-pointer">
                  <div className="flex items-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm">
                    <Upload className="w-4 h-4" />
                    Upload
                  </div>
                  <Input id="doc-upload" type="file" onChange={handleDocUpload} className="hidden" accept=".pdf,.jpg,.png,.doc,.docx" />
                </Label>
              </div>
              
              {uploadingDoc && <p className="text-sm text-gray-600">Uploading and analyzing...</p>}

              <div className="space-y-2 mt-4">
                {medicalDocs.map(doc => (
                  <Card key={doc.id} className="p-3 bg-gray-50">
                    <div className="flex items-start gap-3">
                      <FileText className="w-5 h-5 text-blue-600 flex-shrink-0 mt-1" />
                      <div className="flex-1">
                        <h3 className="font-semibold text-sm">{doc.title}</h3>
                        <p className="text-xs text-gray-600 mt-1">{doc.ai_summary}</p>
                        <p className="text-xs text-gray-500 mt-1">{new Date(doc.upload_date).toLocaleDateString()}</p>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}