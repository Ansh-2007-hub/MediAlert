const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useState, useEffect } from 'react';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Bot, Send, CheckCircle, AlertTriangle, TrendingUp } from 'lucide-react';

import { useMutation, useQueryClient, useQuery } from '@tanstack/react-query';

export default function ProactiveCheckIn({ medications, logs, goals, vitals, wearableData }) {
  const [showCheckIn, setShowCheckIn] = useState(false);
  const [response, setResponse] = useState('');
  const [aiMessage, setAiMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const queryClient = useQueryClient();

  const { data: checkIns = [] } = useQuery({
    queryKey: ['ai-checkins'],
    queryFn: () => db.entities.AICheckIn.list('-check_in_date'),
  });

  useEffect(() => {
    const checkForDailyCheckIn = async () => {
      const today = new Date().toISOString().split('T')[0];
      const todayCheckIn = checkIns.find(c => c.check_in_date.startsWith(today));

      if (!todayCheckIn) {
        await generateCheckIn();
      }
    };

    if (checkIns.length >= 0) {
      checkForDailyCheckIn();
    }
  }, [checkIns.length]);

  const generateCheckIn = async () => {
    setLoading(true);
    
    const adherenceRate = medications.length > 0 
      ? Math.round((logs.slice(0, 7).length / (medications.length * 7)) * 100) 
      : 0;

    const activeGoals = goals.filter(g => g.status === 'active').length;
    const recentVitals = vitals.slice(0, 7);
    const recentWearable = wearableData?.slice(0, 7) || [];

    // Analyze wearable data trends for risk prediction
    const avgHR = recentWearable.length > 0 ? Math.round(recentWearable.reduce((sum, w) => sum + (w.heart_rate || 0), 0) / recentWearable.length) : 0;
    const avgSleep = recentWearable.length > 0 ? (recentWearable.reduce((sum, w) => sum + (w.sleep_hours || 0), 0) / recentWearable.length).toFixed(1) : 0;
    const avgSteps = recentWearable.length > 0 ? Math.round(recentWearable.reduce((sum, w) => sum + (w.steps || 0), 0) / recentWearable.length) : 0;
    
    // Detect concerning trends
    const highHRCount = recentWearable.filter(w => w.heart_rate > 90).length;
    const poorSleepCount = recentWearable.filter(w => w.sleep_hours < 6 || w.sleep_quality === 'poor').length;
    const lowActivityCount = recentWearable.filter(w => w.steps < 5000).length;

    try {
      const message = await db.integrations.Core.InvokeLLM({
        prompt: `You're an advanced AI health assistant with predictive health analytics. Generate a personalized daily check-in with health risk assessment.

HEALTH DATA:
- Medications: ${medications.length} active prescriptions
- 7-day Adherence: ${adherenceRate}%
- Active Goals: ${activeGoals}

WEARABLE DATA ANALYSIS (7 days):
- Avg Heart Rate: ${avgHR} bpm (${highHRCount}/7 days elevated >90bpm)
- Avg Sleep: ${avgSleep} hours/night (${poorSleepCount}/7 days poor quality)
- Avg Steps: ${avgSteps}/day (${lowActivityCount}/7 days <5000 steps)

RECENT VITALS:
${recentVitals.map(v => `- ${new Date(v.date).toLocaleDateString()}: BP ${v.blood_pressure_systolic}/${v.blood_pressure_diastolic}, Mood: ${v.mood}`).join('\n')}

INSTRUCTIONS:
1. Identify potential health risks from trends (e.g., consistent high HR, declining sleep)
2. Provide personalized lifestyle recommendations:
   - Dietary suggestions based on vitals and conditions
   - Specific exercise types suited to current fitness level
   - Stress management techniques if mood/sleep is declining
3. Correlate metrics (e.g., poor sleep → elevated HR, low activity → mood changes)
4. Be warm, encouraging, and actionable (3-4 sentences)
5. If concerning trends detected, mention them with actionable advice

Message:`,
      });

      setAiMessage(message);
      setShowCheckIn(true);

      await db.entities.AICheckIn.create({
        check_in_date: new Date().toISOString(),
        check_in_type: 'daily',
        message: message,
        responded: false
      });

      queryClient.invalidateQueries(['ai-checkins']);
    } catch (error) {
      console.error('Check-in generation failed:', error);
    } finally {
      setLoading(false);
    }
  };

  const submitResponse = async () => {
    const todayCheckIn = checkIns.find(c => 
      c.check_in_date.startsWith(new Date().toISOString().split('T')[0])
    );

    if (todayCheckIn) {
      await db.entities.AICheckIn.update(todayCheckIn.id, {
        user_response: response,
        responded: true
      });

      queryClient.invalidateQueries(['ai-checkins']);
      setShowCheckIn(false);
      setResponse('');
    }
  };

  if (!showCheckIn || loading) return null;

  return (
    <Card className="p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center flex-shrink-0">
          <Bot className="w-5 h-5 text-white" />
        </div>
        <div className="flex-1">
          <h3 className="font-semibold text-sm mb-2">Daily Check-In</h3>
          <p className="text-sm text-gray-700 mb-3">{aiMessage}</p>
          
          <Textarea
            placeholder="How are you feeling today?"
            value={response}
            onChange={(e) => setResponse(e.target.value)}
            rows={2}
            className="mb-2 text-sm"
          />
          
          <div className="flex gap-2">
            <Button
              onClick={submitResponse}
              disabled={!response}
              size="sm"
              className="bg-blue-600"
            >
              <Send className="w-3 h-3 mr-1" />
              Respond
            </Button>
            <Button
              onClick={() => setShowCheckIn(false)}
              variant="outline"
              size="sm"
            >
              Later
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
}