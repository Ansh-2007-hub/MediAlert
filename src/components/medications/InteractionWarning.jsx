import React from 'react';
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { AlertTriangle, X } from "lucide-react";

export default function InteractionWarning({ interactions, onProceed, onCancel }) {
  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-2xl bg-white">
        <div className="p-6">
          <div className="flex items-start gap-4 mb-6">
            <div className="bg-red-100 p-3 rounded-full">
              <AlertTriangle className="w-8 h-8 text-red-600" />
            </div>
            <div className="flex-1">
              <h2 className="text-2xl font-bold text-red-600 mb-2">
                Drug Interaction Warning
              </h2>
              <p className="text-gray-700 font-medium">
                Potential interactions detected with your existing medications
              </p>
            </div>
            <Button variant="ghost" size="icon" onClick={onCancel}>
              <X className="w-5 h-5" />
            </Button>
          </div>

          <div className="bg-red-50 border-2 border-red-200 rounded-lg p-4 mb-6">
            <div className="space-y-4">
              {interactions.map((interaction, idx) => (
                <div key={idx} className="border-b border-red-200 last:border-0 pb-3 last:pb-0">
                  <div className="flex items-start gap-2 mb-2">
                    <AlertTriangle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
                    <div>
                      <h3 className="font-semibold text-red-900">{interaction.medications}</h3>
                      <p className="text-sm text-gray-700 mt-1">{interaction.description}</p>
                      {interaction.severity && (
                        <span className={`inline-block mt-2 px-2 py-1 rounded text-xs font-semibold ${
                          interaction.severity === 'Severe' 
                            ? 'bg-red-600 text-white' 
                            : interaction.severity === 'Moderate'
                            ? 'bg-orange-600 text-white'
                            : 'bg-yellow-600 text-white'
                        }`}>
                          {interaction.severity} Interaction
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
            <div className="flex items-start gap-3">
              <div className="text-2xl">👨⚕️</div>
              <div>
                <h3 className="font-semibold text-blue-900 mb-1">
                  Consult Your Healthcare Professional
                </h3>
                <p className="text-sm text-blue-800">
                  This information is for awareness only. Please consult your doctor or pharmacist 
                  before taking this medication. They can provide personalized advice based on your 
                  complete medical history.
                </p>
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <Button 
              onClick={onCancel}
              variant="outline" 
              className="flex-1 border-2"
            >
              Cancel & Review
            </Button>
            <Button 
              onClick={onProceed}
              className="flex-1 bg-red-600 hover:bg-red-700 text-white"
            >
              I Understand, Proceed Anyway
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
}