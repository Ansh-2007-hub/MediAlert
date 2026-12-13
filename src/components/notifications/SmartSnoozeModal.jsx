import React from 'react';
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Clock } from "lucide-react";

export default function SmartSnoozeModal({ medication, onSelect, onCancel }) {
  const getSnoozeSuggestions = () => {
    const freq = medication.frequency;
    
    if (freq === 'daily') {
      return [
        { label: '5 minutes', minutes: 5, reason: 'Quick reminder' },
        { label: '15 minutes', minutes: 15, reason: 'Short delay' },
        { label: '30 minutes', minutes: 30, reason: 'After meal' },
        { label: '1 hour', minutes: 60, reason: 'Extended delay' }
      ];
    }
    
    if (freq === 'twice_daily' || freq === 'three_times_daily') {
      return [
        { label: '5 minutes', minutes: 5, reason: 'Quick reminder' },
        { label: '10 minutes', minutes: 10, reason: 'Very short delay' },
        { label: '20 minutes', minutes: 20, reason: 'After activity' }
      ];
    }
    
    return [
      { label: '5 minutes', minutes: 5, reason: 'Quick reminder' },
      { label: '15 minutes', minutes: 15, reason: 'Short delay' },
      { label: '30 minutes', minutes: 30, reason: 'Medium delay' }
    ];
  };

  const suggestions = getSnoozeSuggestions();

  return (
    <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
      <Card className="bg-white p-6 max-w-md w-full">
        <div className="flex items-center gap-2 mb-4">
          <Clock className="w-5 h-5 text-blue-600" />
          <h3 className="text-xl font-semibold">Choose Snooze Duration</h3>
        </div>
        
        <p className="text-sm text-gray-600 mb-4">
          Smart suggestions based on your medication schedule
        </p>

        <div className="space-y-2">
          {suggestions.map((sug, idx) => (
            <Button
              key={idx}
              onClick={() => onSelect(sug.minutes)}
              variant="outline"
              className="w-full justify-between hover:bg-blue-50"
            >
              <span className="font-semibold">{sug.label}</span>
              <span className="text-xs text-gray-500">{sug.reason}</span>
            </Button>
          ))}
        </div>

        <Button
          onClick={onCancel}
          variant="ghost"
          className="w-full mt-4"
        >
          Cancel
        </Button>
      </Card>
    </div>
  );
}