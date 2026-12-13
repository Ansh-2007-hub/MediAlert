const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useState } from 'react';
import { Bot, X, Send } from 'lucide-react';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from '@/components/utils/translations';

export default function FloatingChatbot() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const { t } = useTranslation();

  const queryClient = useQueryClient();

  const { data: medications = [] } = useQuery({
    queryKey: ['medications'],
    queryFn: () => db.entities.Medication.list(),
  });

  const { data: logs = [] } = useQuery({
    queryKey: ['medication-logs'],
    queryFn: () => db.entities.MedicationLog.list('-taken_at'),
  });

  const { data: vitals = [] } = useQuery({
    queryKey: ['health-vitals'],
    queryFn: () => db.entities.HealthVital.list('-date'),
  });

  const { data: wearableData = [] } = useQuery({
    queryKey: ['wearable-data'],
    queryFn: () => db.entities.WearableData.list('-date'),
  });

  const { data: goals = [] } = useQuery({
    queryKey: ['health-goals'],
    queryFn: () => db.entities.HealthGoal.list(),
  });

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage = { role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      // Build comprehensive health context
      const recentVitals = vitals.slice(0, 7);
      const recentWearable = wearableData.slice(0, 7);
      const recentLogs = logs.slice(0, 30);
      
      // Calculate trends
      const avgSteps = recentWearable.length > 0 ? Math.round(recentWearable.reduce((sum, w) => sum + (w.steps || 0), 0) / recentWearable.length) : 0;
      const avgSleep = recentWearable.length > 0 ? (recentWearable.reduce((sum, w) => sum + (w.sleep_hours || 0), 0) / recentWearable.length).toFixed(1) : 0;
      const avgHR = recentWearable.length > 0 ? Math.round(recentWearable.reduce((sum, w) => sum + (w.heart_rate || 0), 0) / recentWearable.length) : 0;
      const adherenceRate = medications.length > 0 ? Math.round((recentLogs.length / (medications.length * 7)) * 100) : 0;

      const context = `
HEALTH PROFILE:
Medications: ${medications.length} active prescriptions
Medication Adherence (7 days): ${adherenceRate}%
Active Health Goals: ${goals.filter(g => g.status === 'active').length}

RECENT VITALS (Last 7 days):
${recentVitals.map(v => `- ${new Date(v.date).toLocaleDateString()}: BP ${v.blood_pressure_systolic}/${v.blood_pressure_diastolic}, HR ${v.heart_rate}bpm, Glucose ${v.glucose_level}mg/dL, Mood: ${v.mood}`).join('\n')}

WEARABLE DATA (Last 7 days):
Average Steps: ${avgSteps}/day
Average Sleep: ${avgSleep} hours/night
Average Heart Rate: ${avgHR} bpm
Recent Activity: ${recentWearable.slice(0, 3).map(w => `${new Date(w.date).toLocaleDateString()}: ${w.steps} steps, ${w.sleep_hours}h sleep, ${w.sleep_quality} quality`).join('; ')}

HEALTH GOALS:
${goals.filter(g => g.status === 'active').slice(0, 3).map(g => `- ${g.title}: ${g.current_value}/${g.target_value} (${Math.round((g.current_value/g.target_value)*100)}%)`).join('\n')}
`;

      const response = await db.integrations.Core.InvokeLLM({
        prompt: `You are an advanced AI health assistant with deep medical knowledge. Analyze the comprehensive health data and provide personalized insights.

${context}

USER QUESTION: ${input}

INSTRUCTIONS:
- Identify correlations between metrics (e.g., poor sleep → higher heart rate, low activity → mood changes)
- Detect potential health risks or concerning trends
- Provide actionable, evidence-based advice
- Be empathetic and conversational
- If asked about correlations, analyze the data thoroughly
- Suggest specific improvements for sleep quality, stress management, or activity levels
- Keep response concise (3-4 sentences) unless complex analysis is needed

Respond now:`,
      });

      setMessages(prev => [...prev, { role: 'assistant', content: response }]);
    } catch (error) {
      setMessages(prev => [...prev, { role: 'assistant', content: 'Sorry, I encountered an error. Please try again.' }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Floating Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed bottom-6 left-6 w-14 h-14 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-full shadow-lg hover:shadow-xl transition-all z-50 flex items-center justify-center"
        >
          <Bot className="w-6 h-6" />
        </button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <Card className="fixed bottom-6 left-6 w-80 h-96 shadow-2xl z-50 flex flex-col">
          <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-3 rounded-t-xl flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5" />
              <span className="font-semibold text-sm">{t('aiHealthAssistant')}</span>
            </div>
            <button onClick={() => setIsOpen(false)} className="hover:bg-white/20 rounded p-1">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2 bg-gray-50">
            {messages.length === 0 && (
              <div className="text-center text-xs text-gray-500 mt-8">
                {t('hiAskMe')}
              </div>
            )}
            {messages.map((msg, idx) => (
              <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] p-2 rounded-lg text-xs ${
                  msg.role === 'user' 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-white border border-gray-200'
                }`}>
                  {msg.content}
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex justify-start">
                <div className="bg-white border border-gray-200 p-2 rounded-lg text-xs">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="p-3 border-t bg-white rounded-b-xl">
            <div className="flex gap-2">
              <Textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), handleSend())}
                placeholder={t('askMeAnything')}
                rows={2}
                className="text-xs"
              />
              <Button onClick={handleSend} disabled={loading || !input.trim()} size="sm" className="bg-blue-600">
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </Card>
      )}
    </>
  );
}