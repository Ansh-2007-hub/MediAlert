const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useState } from 'react';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Calendar, Plus, Trash2, Bell } from "lucide-react";
import { format } from "date-fns";

export default function MedicalTests() {
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({ test_name: '', test_date: '', notes: '', is_active: true });
  const queryClient = useQueryClient();

  const { data: tests = [] } = useQuery({
    queryKey: ['medical-tests'],
    queryFn: () => db.entities.MedicalTest.list('-test_date'),
  });

  const createMutation = useMutation({
    mutationFn: (data) => db.entities.MedicalTest.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['medical-tests']);
      setShowForm(false);
      setFormData({ test_name: '', test_date: '', notes: '', is_active: true });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => db.entities.MedicalTest.delete(id),
    onSuccess: () => queryClient.invalidateQueries(['medical-tests']),
  });

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold">Medical Tests</h1>
            <p className="text-gray-600">Schedule and track your medical appointments</p>
          </div>
          <Button onClick={() => setShowForm(!showForm)} className="bg-orange-600 hover:bg-orange-700">
            <Plus className="w-4 h-4 mr-2" />
            Add Test
          </Button>
        </div>

        {showForm && (
          <Card className="p-6 mb-6">
            <h2 className="text-xl font-semibold mb-4">Schedule Medical Test</h2>
            <div className="space-y-4">
              <div>
                <Label>Test Name</Label>
                <Input
                  value={formData.test_name}
                  onChange={(e) => setFormData({ ...formData, test_name: e.target.value })}
                  placeholder="e.g., Blood Test, X-Ray"
                />
              </div>
              <div>
                <Label>Test Date</Label>
                <Input
                  type="date"
                  value={formData.test_date}
                  onChange={(e) => setFormData({ ...formData, test_date: e.target.value })}
                />
              </div>
              <div>
                <Label>Notes</Label>
                <Textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Any special instructions or preparations"
                  rows={3}
                />
              </div>
              <div className="flex gap-3">
                <Button onClick={() => setShowForm(false)} variant="outline" className="flex-1">
                  Cancel
                </Button>
                <Button onClick={() => createMutation.mutate(formData)} className="flex-1 bg-orange-600">
                  Schedule Test
                </Button>
              </div>
            </div>
          </Card>
        )}

        <div className="space-y-4">
          {tests.map((test) => {
            const testDate = new Date(test.test_date);
            const today = new Date();
            const isUpcoming = testDate >= today;
            
            return (
              <Card key={test.id} className={`p-6 ${isUpcoming ? 'border-orange-200 bg-orange-50' : 'bg-gray-50'}`}>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-4">
                    <div className={`p-3 rounded-full ${isUpcoming ? 'bg-orange-100' : 'bg-gray-200'}`}>
                      <Calendar className={`w-6 h-6 ${isUpcoming ? 'text-orange-600' : 'text-gray-500'}`} />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg">{test.test_name}</h3>
                      <p className="text-sm text-gray-600">
                        {format(testDate, 'MMMM d, yyyy')}
                      </p>
                      {test.notes && <p className="text-sm text-gray-700 mt-1">{test.notes}</p>}
                      {isUpcoming && (
                        <div className="flex items-center gap-1 text-orange-600 text-sm mt-2">
                          <Bell className="w-4 h-4" />
                          <span>You'll be reminded 1 day before</span>
                        </div>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => deleteMutation.mutate(test.id)}
                    className="text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>

        {tests.length === 0 && !showForm && (
          <div className="text-center py-12">
            <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 mb-4">No medical tests scheduled</p>
            <Button onClick={() => setShowForm(true)} className="bg-orange-600">
              <Plus className="w-4 h-4 mr-2" />
              Schedule First Test
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}