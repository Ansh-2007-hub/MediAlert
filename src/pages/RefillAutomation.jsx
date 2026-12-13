const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useState, useEffect } from 'react';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Pill, Send, Clock, Loader2 } from "lucide-react";

export default function RefillAutomation() {
  const [predictions, setPredictions] = useState([]);
  const [loadingPredictions, setLoadingPredictions] = useState(false);
  const [selectedMed, setSelectedMed] = useState(null);
  const [showPharmacyModal, setShowPharmacyModal] = useState(false);
  const queryClient = useQueryClient();

  const { data: medications = [] } = useQuery({
    queryKey: ['medications'],
    queryFn: () => db.entities.Medication.list(),
  });

  const { data: logs = [] } = useQuery({
    queryKey: ['medication-logs'],
    queryFn: () => db.entities.MedicationLog.list('-taken_at'),
  });

  const { data: pharmacies = [] } = useQuery({
    queryKey: ['pharmacies'],
    queryFn: () => db.entities.Pharmacy.list(),
  });

  const predictRefillNeeds = async () => {
    setLoadingPredictions(true);
    try {
      const medsWithQuantity = medications.filter(m => m.quantity);
      
      const result = await db.integrations.Core.InvokeLLM({
        prompt: `Analyze medication usage and predict refill needs:

Medications:
${JSON.stringify(medsWithQuantity.map(m => ({
  name: m.name,
  current_quantity: m.quantity,
  frequency: m.frequency,
  dosage: m.dosage
})))}

Recent logs (last 30 days): ${logs.slice(0, 30).length} doses taken

For each medication, predict:
1. Days until refill needed
2. Recommended refill date
3. Suggested quantity to order
4. Urgency level (low/medium/high)`,
        response_json_schema: {
          type: "object",
          properties: {
            predictions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  medication_name: { type: "string" },
                  days_until_refill: { type: "number" },
                  recommended_date: { type: "string" },
                  suggested_quantity: { type: "number" },
                  urgency: { type: "string" }
                }
              }
            }
          }
        }
      });

      setPredictions(result.predictions || []);
    } catch (error) {
      console.error('Failed to predict refills:', error);
    } finally {
      setLoadingPredictions(false);
    }
  };

  useEffect(() => {
    if (medications.length > 0 && logs.length > 0) {
      predictRefillNeeds();
    }
  }, [medications.length, logs.length]);

  const handleRequestRefill = (medication) => {
    setSelectedMed(medication);
    setShowPharmacyModal(true);
  };

  const handlePharmacySelect = async (pharmacy) => {
    const user = await db.auth.me();
    
    // Send refill request to pharmacy
    await db.integrations.Core.SendEmail({
      to: pharmacy.email,
      subject: `🔄 Refill Request - ${selectedMed.name}`,
      body: `
Dear ${pharmacy.name} Team,

MEDICATION REFILL REQUEST

Patient Information:
- Name: ${user.full_name}
- Email: ${user.email}
- Phone: ${user.phone || 'Not provided'}

Medication Details:
- Name: ${selectedMed.name}
- Dosage: ${selectedMed.dosage || 'N/A'}
- Current Quantity: ${selectedMed.quantity || 0} doses
- Requested Quantity: 30 doses

Prescription Instructions:
${selectedMed.instructions || 'As prescribed'}

Estimated Delivery: ${pharmacy.estimated_delivery_days} days

Please confirm this refill request and provide:
1. Price estimate
2. Availability status
3. Estimated pickup/delivery date

Patient can be reached at: ${user.email}

Thank you,
MediAlert Automated Refill System
      `
    });

    // Send confirmation to user
    await db.integrations.Core.SendEmail({
      to: user.email,
      subject: `Refill Request Sent - ${selectedMed.name}`,
      body: `
Hello ${user.full_name},

Your refill request has been sent to ${pharmacy.name}.

Medication: ${selectedMed.name} (${selectedMed.dosage})
Quantity: 30 doses
Pharmacy: ${pharmacy.name}
Est. Delivery: ${pharmacy.estimated_delivery_days} days

You will receive a confirmation from the pharmacy shortly.

Track your refill status in the MediAlert app.

Best regards,
MediAlert Team
      `
    });

    // Create refill request record
    await db.entities.RefillRequest.create({
      medication_name: selectedMed.name,
      medication_id: selectedMed.id,
      quantity_requested: 30,
      pharmacy_email: pharmacy.email,
      status: 'pending',
      notes: `Est. delivery: ${pharmacy.estimated_delivery_days} days`
    });

    // Add to shopping list
    await db.entities.ShoppingList.create({
      medication_name: selectedMed.name,
      quantity_needed: 30,
      is_purchased: false,
      notes: `Refill from ${pharmacy.name} - Est. ${pharmacy.estimated_delivery_days} days`
    });

    queryClient.invalidateQueries(['shopping-list']);
    queryClient.invalidateQueries(['refill-requests']);
    setShowPharmacyModal(false);
    setSelectedMed(null);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 to-blue-50 p-6">
      {showPharmacyModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            <h2 className="text-2xl font-bold mb-4">Select Pharmacy</h2>
            <p className="text-gray-600 mb-6">Choose a pharmacy to send your refill request</p>
            
            {pharmacies.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-500 mb-4">No pharmacies added yet.</p>
                <Button onClick={() => window.location.href = '/pharmacies'} className="bg-blue-600">
                  Add Pharmacy
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {pharmacies.map((pharmacy) => (
                  <button
                    key={pharmacy.id}
                    onClick={() => handlePharmacySelect(pharmacy)}
                    className="w-full p-4 border-2 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-colors text-left"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-semibold text-lg">{pharmacy.name}</h3>
                        {pharmacy.address && <p className="text-sm text-gray-600">{pharmacy.address}</p>}
                        <p className="text-sm text-gray-500 mt-1">📞 {pharmacy.phone}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-500">Est. Delivery</p>
                        <p className="font-semibold text-blue-600">{pharmacy.estimated_delivery_days} days</p>
                        {pharmacy.is_preferred && (
                          <span className="text-xs bg-yellow-100 text-yellow-800 px-2 py-1 rounded mt-1 inline-block">
                            Preferred
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
            
            <Button onClick={() => setShowPharmacyModal(false)} variant="outline" className="w-full mt-4">
              Cancel
            </Button>
          </div>
        </div>
      )}
      
      <div className="max-w-5xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Refill Automation</h1>
          <p className="text-gray-600 mt-1">AI-powered predictions for medication refills</p>
        </div>

        <Card className="p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-blue-600" />
              <h2 className="text-xl font-semibold">Refill Predictions</h2>
            </div>
            <Button 
              onClick={predictRefillNeeds}
              disabled={loadingPredictions}
              variant="outline"
            >
              {loadingPredictions ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Analyzing...
                </>
              ) : (
                'Refresh Predictions'
              )}
            </Button>
          </div>

          {predictions.length === 0 && !loadingPredictions ? (
            <p className="text-center text-gray-500 py-8">No predictions available yet</p>
          ) : (
            <div className="space-y-4">
              {predictions.map((pred, idx) => {
                const medication = medications.find(m => m.name === pred.medication_name);
                if (!medication) return null;

                return (
                  <div 
                    key={idx}
                    className={`p-4 rounded-lg border-2 ${
                      pred.urgency === 'high' ? 'bg-red-50 border-red-300' :
                      pred.urgency === 'medium' ? 'bg-yellow-50 border-yellow-300' :
                      'bg-green-50 border-green-300'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <Pill className="w-5 h-5" style={{ color: medication.color }} />
                          <h3 className="font-semibold text-lg">{pred.medication_name}</h3>
                          <span className={`px-2 py-1 rounded text-xs font-semibold ${
                            pred.urgency === 'high' ? 'bg-red-100 text-red-800' :
                            pred.urgency === 'medium' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-green-100 text-green-800'
                          }`}>
                            {pred.urgency} urgency
                          </span>
                        </div>
                        <div className="grid md:grid-cols-3 gap-4 text-sm mb-3">
                          <div>
                            <span className="text-gray-600">Days until refill:</span>
                            <span className="font-semibold ml-1">{pred.days_until_refill}</span>
                          </div>
                          <div>
                            <span className="text-gray-600">Recommended date:</span>
                            <span className="font-semibold ml-1">{new Date(pred.recommended_date).toLocaleDateString()}</span>
                          </div>
                          <div>
                            <span className="text-gray-600">Suggested quantity:</span>
                            <span className="font-semibold ml-1">{pred.suggested_quantity}</span>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          onClick={() => handleRequestRefill(medication)}
                          className="bg-blue-600 hover:bg-blue-700"
                        >
                          <Send className="w-4 h-4 mr-1" />
                          Request Refill
                        </Button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="p-6 bg-blue-50 border-blue-200">
          <h3 className="font-semibold text-blue-900 mb-2">How It Works</h3>
          <ul className="space-y-2 text-sm text-blue-800">
            <li>• AI analyzes your medication usage patterns</li>
            <li>• Predicts when you'll need refills based on current stock and frequency</li>
            <li>• Sends automated email reminders to you</li>
            <li>• Adds medications to your shopping list automatically</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}