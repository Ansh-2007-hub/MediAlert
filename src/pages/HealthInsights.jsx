const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useState } from 'react';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Brain, TrendingUp, AlertCircle, Lightbulb, Award, Loader2, Target, Trophy } from "lucide-react";

export default function HealthInsights() {
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [goalForm, setGoalForm] = useState({
    goal_type: 'adherence',
    title: '',
    description: '',
    target_value: 100,
    target_date: '',
  });
  const queryClient = useQueryClient();

  const { data: vitals = [] } = useQuery({
    queryKey: ['health-vitals'],
    queryFn: () => db.entities.HealthVital.list('-date'),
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
    queryFn: () => db.entities.HealthGoal.list('-created_date'),
  });

  const createGoalMutation = useMutation({
    mutationFn: (data) => db.entities.HealthGoal.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['health-goals']);
      setShowGoalForm(false);
      setGoalForm({ goal_type: 'adherence', title: '', description: '', target_value: 100, target_date: '' });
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

  const handleCreateGoal = async () => {
    if (!goalForm.title || !goalForm.target_date) return;
    
    const aiSuggestion = await db.integrations.Core.InvokeLLM({
      prompt: `Provide a brief, motivational suggestion for achieving this health goal:
Goal Type: ${goalForm.goal_type}
Title: ${goalForm.title}
Target: ${goalForm.target_value}
Description: ${goalForm.description || 'N/A'}

Give 2-3 actionable tips to achieve this goal.`,
    });

    createGoalMutation.mutate({
      ...goalForm,
      ai_suggestions: aiSuggestion,
    });
  };

  const generateInsights = async () => {
    setLoading(true);
    try {
      const recentVitals = vitals.slice(0, 30);
      const recentLogs = logs.slice(0, 100);
      
      const adherenceRate = medications.length > 0 
        ? Math.round((recentLogs.length / (medications.length * 30)) * 100) 
        : 0;

      const result = await db.integrations.Core.InvokeLLM({
        prompt: `Analyze this health data and provide personalized coaching insights:

Health Vitals (last 30 entries):
${JSON.stringify(recentVitals.map(v => ({
  date: v.date,
  bp: v.blood_pressure_systolic ? `${v.blood_pressure_systolic}/${v.blood_pressure_diastolic}` : null,
  heart_rate: v.heart_rate,
  glucose: v.glucose_level,
  mood: v.mood,
  notes: v.notes
})))}

Medication Adherence: ${adherenceRate}%
Total doses taken in last 30 days: ${recentLogs.length}
Current adherence streak: ${calculateStreak()} days

Provide proactive health coaching:
1. Key health trends and patterns
2. Correlations between medication adherence and health metrics
3. Mood pattern analysis
4. Personalized recommendations for lifestyle adjustments
5. Specific concerns that should be discussed with a doctor
6. Positive achievements to celebrate
7. Motivational challenges to improve health

Be specific, actionable, and encouraging like a health coach.`,
        response_json_schema: {
          type: "object",
          properties: {
            health_trends: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  metric: { type: "string" },
                  trend: { type: "string" },
                  status: { type: "string" }
                }
              }
            },
            correlations: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  finding: { type: "string" },
                  recommendation: { type: "string" }
                }
              }
            },
            mood_analysis: {
              type: "object",
              properties: {
                patterns: { type: "string" },
                triggers: { type: "string" }
              }
            },
            lifestyle_recommendations: {
              type: "array",
              items: { type: "string" }
            },
            doctor_concerns: {
              type: "array",
              items: { type: "string" }
            },
            achievements: {
              type: "array",
              items: { type: "string" }
            },
            challenges: {
              type: "array",
              items: { type: "string" }
            }
          }
        }
      });

      setInsights(result);

      // Update goal progress
      for (const goal of goals) {
        if (goal.status === 'active') {
          let currentValue = 0;
          
          if (goal.goal_type === 'adherence') {
            const streak = calculateStreak();
            currentValue = Math.min(streak, goal.target_value);
          }
          
          if (currentValue !== goal.current_value) {
            await db.entities.HealthGoal.update(goal.id, { current_value: currentValue });
            
            if (currentValue >= goal.target_value) {
              await db.entities.HealthGoal.update(goal.id, { status: 'completed' });
              await db.entities.Badge.create({
                badge_type: 'custom',
                earned_date: new Date().toISOString(),
                title: `Goal Achieved: ${goal.title}`,
                description: `Completed health goal on ${new Date().toLocaleDateString()}`
              });
              queryClient.invalidateQueries(['badges']);
            }
          }
        }
      }

      // Award insight badge
      const badges = await db.entities.Badge.list();
      if (!badges.find(b => b.badge_type === 'consistent_tracker')) {
        await db.entities.Badge.create({
          badge_type: 'consistent_tracker',
          earned_date: new Date().toISOString(),
          title: 'Health Detective',
          description: 'Generated your first AI health insights!'
        });
        queryClient.invalidateQueries(['badges']);
      }
    } catch (error) {
      console.error('Failed to generate insights:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-pink-50 p-6">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">AI Health Insights</h1>
            <p className="text-gray-600 mt-1">Personalized health coaching powered by AI</p>
          </div>
          <Button
            onClick={() => setShowGoalForm(!showGoalForm)}
            className="bg-purple-600 hover:bg-purple-700"
          >
            <Target className="w-4 h-4 mr-2" />
            Set Health Goal
          </Button>
        </div>

        {showGoalForm && (
          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4">Set New Health Goal</h2>
            <div className="space-y-4">
              <div>
                <Label>Goal Type</Label>
                <Select value={goalForm.goal_type} onValueChange={(v) => setGoalForm({ ...goalForm, goal_type: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="adherence">Medication Adherence</SelectItem>
                    <SelectItem value="vitals">Health Vitals</SelectItem>
                    <SelectItem value="mood">Mood Improvement</SelectItem>
                    <SelectItem value="weight">Weight Management</SelectItem>
                    <SelectItem value="exercise">Exercise</SelectItem>
                    <SelectItem value="custom">Custom Goal</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Goal Title</Label>
                <Input
                  value={goalForm.title}
                  onChange={(e) => setGoalForm({ ...goalForm, title: e.target.value })}
                  placeholder="e.g., 30-day medication streak"
                />
              </div>
              <div>
                <Label>Description (Optional)</Label>
                <Input
                  value={goalForm.description}
                  onChange={(e) => setGoalForm({ ...goalForm, description: e.target.value })}
                  placeholder="Additional details about your goal"
                />
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label>Target Value</Label>
                  <Input
                    type="number"
                    value={goalForm.target_value}
                    onChange={(e) => setGoalForm({ ...goalForm, target_value: parseInt(e.target.value) })}
                  />
                </div>
                <div>
                  <Label>Target Date</Label>
                  <Input
                    type="date"
                    value={goalForm.target_date}
                    onChange={(e) => setGoalForm({ ...goalForm, target_date: e.target.value })}
                  />
                </div>
              </div>
              <div className="flex gap-3">
                <Button onClick={() => setShowGoalForm(false)} variant="outline" className="flex-1">
                  Cancel
                </Button>
                <Button onClick={handleCreateGoal} className="flex-1 bg-purple-600" disabled={createGoalMutation.isPending}>
                  Create Goal
                </Button>
              </div>
            </div>
          </Card>
        )}

        {goals.filter(g => g.status === 'active').length > 0 && (
          <Card className="p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
              <Target className="w-5 h-5 text-purple-600" />
              Active Health Goals
            </h2>
            <div className="space-y-4">
              {goals.filter(g => g.status === 'active').map((goal) => (
                <div key={goal.id} className="p-4 bg-gradient-to-r from-purple-50 to-pink-50 rounded-lg border border-purple-200">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-semibold text-lg">{goal.title}</h3>
                      {goal.description && <p className="text-sm text-gray-600">{goal.description}</p>}
                    </div>
                    <Trophy className="w-6 h-6 text-purple-600" />
                  </div>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-600">Progress</span>
                      <span className="font-semibold">{goal.current_value || 0} / {goal.target_value}</span>
                    </div>
                    <Progress value={((goal.current_value || 0) / goal.target_value) * 100} className="h-2" />
                    <div className="text-xs text-gray-500">
                      Target: {new Date(goal.target_date).toLocaleDateString()}
                    </div>
                  </div>
                  {goal.ai_suggestions && (
                    <div className="mt-3 p-3 bg-white rounded-lg text-sm">
                      <p className="font-semibold text-purple-700 mb-1">AI Tips:</p>
                      <p className="text-gray-700">{goal.ai_suggestions}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Card>
        )}

        {vitals.length === 0 && (
          <Card className="p-8 text-center">
            <Brain className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold mb-2">No Health Data Yet</h3>
            <p className="text-gray-600">Start logging your vitals to receive AI-powered insights</p>
          </Card>
        )}

        <Button
          onClick={generateInsights}
          disabled={loading || vitals.length === 0}
          className="w-full bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
          size="lg"
        >
          {loading ? (
            <>
              <Loader2 className="w-5 h-5 mr-2 animate-spin" />
              Analyzing your health data...
            </>
          ) : (
            <>
              <Brain className="w-5 h-5 mr-2" />
              Generate AI Health Insights
            </>
          )}
        </Button>

        {insights && (
          <>
            {insights.achievements?.length > 0 && (
              <Card className="p-6 bg-gradient-to-r from-green-50 to-emerald-50 border-green-200">
                <div className="flex items-center gap-2 mb-4">
                  <Award className="w-6 h-6 text-green-600" />
                  <h2 className="text-xl font-semibold text-green-900">Celebrate Your Wins! 🎉</h2>
                </div>
                <div className="space-y-2">
                  {insights.achievements.map((achievement, idx) => (
                    <div key={idx} className="flex items-start gap-2">
                      <span className="text-green-600">✓</span>
                      <p className="text-green-800">{achievement}</p>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {insights.challenges?.length > 0 && (
              <Card className="p-6 bg-gradient-to-r from-orange-50 to-amber-50 border-orange-200">
                <div className="flex items-center gap-2 mb-4">
                  <Trophy className="w-6 h-6 text-orange-600" />
                  <h2 className="text-xl font-semibold text-orange-900">Health Challenges</h2>
                </div>
                <div className="space-y-2">
                  {insights.challenges.map((challenge, idx) => (
                    <div key={idx} className="flex items-start gap-2 p-3 bg-white rounded-lg">
                      <span className="text-orange-600">🎯</span>
                      <p className="text-orange-800">{challenge}</p>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {insights.health_trends?.length > 0 && (
              <Card className="p-6">
                <div className="flex items-center gap-2 mb-4">
                  <TrendingUp className="w-5 h-5 text-blue-600" />
                  <h2 className="text-xl font-semibold">Health Trends</h2>
                </div>
                <div className="grid md:grid-cols-2 gap-4">
                  {insights.health_trends.map((trend, idx) => (
                    <div key={idx} className="p-4 bg-blue-50 rounded-lg">
                      <h3 className="font-semibold text-blue-900">{trend.metric}</h3>
                      <p className="text-sm text-blue-700 mt-1">{trend.trend}</p>
                      <span className={`inline-block mt-2 px-2 py-1 rounded text-xs font-semibold ${
                        trend.status === 'good' ? 'bg-green-100 text-green-800' :
                        trend.status === 'concerning' ? 'bg-orange-100 text-orange-800' :
                        'bg-gray-100 text-gray-800'
                      }`}>
                        {trend.status}
                      </span>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {insights.mood_analysis && (
              <Card className="p-6">
                <div className="flex items-center gap-2 mb-4">
                  <span className="text-2xl">😊</span>
                  <h2 className="text-xl font-semibold">Mood Analysis</h2>
                </div>
                <div className="space-y-3">
                  <div>
                    <h3 className="font-semibold text-purple-900 mb-1">Patterns</h3>
                    <p className="text-gray-700">{insights.mood_analysis.patterns}</p>
                  </div>
                  <div>
                    <h3 className="font-semibold text-purple-900 mb-1">Potential Triggers</h3>
                    <p className="text-gray-700">{insights.mood_analysis.triggers}</p>
                  </div>
                </div>
              </Card>
            )}

            {insights.correlations?.length > 0 && (
              <Card className="p-6">
                <div className="flex items-center gap-2 mb-4">
                  <Lightbulb className="w-5 h-5 text-yellow-600" />
                  <h2 className="text-xl font-semibold">Key Correlations</h2>
                </div>
                <div className="space-y-4">
                  {insights.correlations.map((corr, idx) => (
                    <div key={idx} className="p-4 bg-yellow-50 rounded-lg">
                      <h3 className="font-semibold text-yellow-900 mb-2">{corr.finding}</h3>
                      <p className="text-sm text-yellow-800">{corr.recommendation}</p>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {insights.lifestyle_recommendations?.length > 0 && (
              <Card className="p-6">
                <div className="flex items-center gap-2 mb-4">
                  <TrendingUp className="w-5 h-5 text-indigo-600" />
                  <h2 className="text-xl font-semibold">Lifestyle Recommendations</h2>
                </div>
                <ul className="space-y-2">
                  {insights.lifestyle_recommendations.map((rec, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-indigo-600 mt-1">→</span>
                      <p className="text-gray-700">{rec}</p>
                    </li>
                  ))}
                </ul>
              </Card>
            )}

            {insights.doctor_concerns?.length > 0 && (
              <Card className="p-6 bg-red-50 border-red-200">
                <div className="flex items-center gap-2 mb-4">
                  <AlertCircle className="w-6 h-6 text-red-600" />
                  <h2 className="text-xl font-semibold text-red-900">Discuss with Your Doctor</h2>
                </div>
                <ul className="space-y-2">
                  {insights.doctor_concerns.map((concern, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-red-600 mt-1">!</span>
                      <p className="text-red-800">{concern}</p>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </>
        )}
      </div>
    </div>
  );
}