const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, X, Loader2 } from "lucide-react";

import InteractionWarning from './InteractionWarning';

const COLORS = [
  { name: 'Blue', value: '#3b82f6' },
  { name: 'Red', value: '#ef4444' },
  { name: 'Green', value: '#10b981' },
  { name: 'Purple', value: '#8b5cf6' },
  { name: 'Orange', value: '#f97316' },
  { name: 'Pink', value: '#ec4899' },
];

export default function AddMedicationForm({ medication, onSubmit, onCancel, existingMedications = [] }) {
  const [formData, setFormData] = useState(medication || {
    name: '',
    dosage: '',
    quantity: 0,
    time: '',
    frequency: 'daily',
    additional_times: [],
    start_date: '',
    end_date: '',
    instructions: '',
    is_active: true,
    color: '#3b82f6'
  });

  const [newTime, setNewTime] = useState('');
  const [checking, setChecking] = useState(false);
  const [interactions, setInteractions] = useState(null);
  const [showWarning, setShowWarning] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Skip interaction check if editing existing medication or no other medications
    if (medication || existingMedications.length === 0) {
      onSubmit(formData);
      return;
    }

    // Check for drug interactions
    setChecking(true);
    try {
      const medicationList = existingMedications.map(m => m.name).join(', ');
      
      const result = await db.integrations.Core.InvokeLLM({
        prompt: `Check for drug interactions between the new medication "${formData.name}" and these existing medications: ${medicationList}.

Analyze potential interactions and return them in a structured format. Focus on clinically significant interactions only.

If there are no significant interactions, return an empty interactions array.`,
        add_context_from_internet: true,
        response_json_schema: {
          type: "object",
          properties: {
            has_interactions: { type: "boolean" },
            interactions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  medications: { type: "string" },
                  description: { type: "string" },
                  severity: { type: "string" }
                }
              }
            }
          }
        }
      });

      if (result.has_interactions && result.interactions.length > 0) {
        setInteractions(result.interactions);
        setShowWarning(true);
      } else {
        onSubmit(formData);
      }
    } catch (error) {
      console.error('Interaction check failed:', error);
      // Proceed anyway if check fails
      onSubmit(formData);
    } finally {
      setChecking(false);
    }
  };

  const handleProceedAnyway = () => {
    setShowWarning(false);
    onSubmit(formData);
  };

  const addAdditionalTime = () => {
    if (newTime && !formData.additional_times.includes(newTime)) {
      setFormData({
        ...formData,
        additional_times: [...(formData.additional_times || []), newTime]
      });
      setNewTime('');
    }
  };

  const removeAdditionalTime = (timeToRemove) => {
    setFormData({
      ...formData,
      additional_times: formData.additional_times.filter(t => t !== timeToRemove)
    });
  };

  return (
    <>
      {showWarning && (
        <InteractionWarning
          interactions={interactions}
          onProceed={handleProceedAnyway}
          onCancel={() => setShowWarning(false)}
        />
      )}
      
      <Card>
        <CardHeader>
          <CardTitle>{medication ? 'Edit Medication' : 'Add New Medication'}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Medication Name *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g., Aspirin"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="dosage">Dosage *</Label>
              <Input
                id="dosage"
                value={formData.dosage}
                onChange={(e) => setFormData({ ...formData, dosage: e.target.value })}
                placeholder="e.g., 500mg"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="quantity">Quantity (Pills) *</Label>
              <Input
                id="quantity"
                type="number"
                min="1"
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) || 0 })}
                placeholder="e.g., 30"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="time">Time *</Label>
              <Input
                id="time"
                type="time"
                value={formData.time}
                onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="frequency">Frequency</Label>
              <Select
                value={formData.frequency}
                onValueChange={(value) => setFormData({ ...formData, frequency: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="daily">Daily</SelectItem>
                  <SelectItem value="twice_daily">Twice Daily</SelectItem>
                  <SelectItem value="three_times_daily">Three Times Daily</SelectItem>
                  <SelectItem value="weekly">Weekly</SelectItem>
                  <SelectItem value="as_needed">As Needed</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {['twice_daily', 'three_times_daily'].includes(formData.frequency) && (
            <div className="space-y-2">
              <Label>Additional Times</Label>
              <div className="flex gap-2">
                <Input
                  type="time"
                  value={newTime}
                  onChange={(e) => setNewTime(e.target.value)}
                  placeholder="Add time"
                />
                <Button type="button" onClick={addAdditionalTime} size="icon">
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-2 mt-2">
                {formData.additional_times?.map((time, index) => (
                  <div key={index} className="flex items-center gap-1 bg-gray-100 px-3 py-1 rounded-full">
                    <span className="text-sm">{time}</span>
                    <button
                      type="button"
                      onClick={() => removeAdditionalTime(time)}
                      className="text-gray-500 hover:text-red-500"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
            )}

            <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="start_date">Start Date *</Label>
              <Input
                id="start_date"
                type="date"
                value={formData.start_date}
                onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="end_date">End Date *</Label>
              <Input
                id="end_date"
                type="date"
                value={formData.end_date}
                onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                required
              />
            </div>
            </div>

            <div className="space-y-2">
            <Label htmlFor="instructions">Instructions *</Label>
            <Textarea
              id="instructions"
              value={formData.instructions}
              onChange={(e) => setFormData({ ...formData, instructions: e.target.value })}
              placeholder="e.g., Take with food"
              rows={3}
              required
            />
          </div>

          <div className="space-y-2">
            <Label>Color</Label>
            <div className="flex gap-2">
              {COLORS.map((color) => (
                <button
                  key={color.value}
                  type="button"
                  onClick={() => setFormData({ ...formData, color: color.value })}
                  className={`w-8 h-8 rounded-full border-2 ${
                    formData.color === color.value ? 'border-gray-900' : 'border-gray-300'
                  }`}
                  style={{ backgroundColor: color.value }}
                  title={color.name}
                />
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <Button type="button" variant="outline" onClick={onCancel} className="flex-1" disabled={checking}>
              Cancel
            </Button>
            <Button type="submit" className="flex-1 bg-cyan-500 hover:bg-cyan-600" disabled={checking}>
              {checking ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Checking Interactions...
                </>
              ) : (
                <>{medication ? 'Update' : 'Add'} Medication</>
              )}
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  </>
  );
}