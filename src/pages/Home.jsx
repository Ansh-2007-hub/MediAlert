const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useState, useEffect } from 'react';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ScanLine, Plus, Flame, Award, Zap, AlertTriangle, Calendar, TrendingDown, Pill as PillIcon, Users, Activity, Bell } from "lucide-react";
import { AnimatePresence } from "framer-motion";
import { Link } from 'react-router-dom';
import { createPageUrl } from '../utils';
import { useTranslation } from '@/components/utils/translations';
import MedicationAlert from '../components/medications/MedicationAlert';
import QRScanner from '../components/medications/QRScanner';
import LowStockAlert from '../components/medications/LowStockAlert';
import MotivationalCoach from '../components/health/MotivationalCoach';
import WellnessScoreCard from '../components/gamification/WellnessScoreCard';
import ProactiveCheckIn from '../components/ai/ProactiveCheckIn';

export default function Home() {
  const [user, setUser] = useState(null);
  const [activeAlerts, setActiveAlerts] = useState([]);
  const [snoozeTimers, setSnoozeTimers] = useState({});
  const [showScanner, setShowScanner] = useState(false);
  const [shoppingList, setShoppingList] = useState([]);
  const { t } = useTranslation();

  const queryClient = useQueryClient();

  useEffect(() => {
    db.auth.me().then(setUser).catch(() => {});
    // Load shopping list from user data
    db.auth.me().then(u => {
      setUser(u);
      if (u.shopping_list) setShoppingList(u.shopping_list);
    }).catch(() => {});
  }, []);

  const { data: medications = [] } = useQuery({
    queryKey: ['medications'],
    queryFn: () => db.entities.Medication.filter({ is_active: true }),
    refetchInterval: 60000,
  });

  const { data: logs = [] } = useQuery({
    queryKey: ['medication-logs'],
    queryFn: () => db.entities.MedicationLog.list('-taken_at'),
  });

  const { data: badges = [] } = useQuery({
    queryKey: ['badges'],
    queryFn: () => db.entities.Badge.list('-earned_date'),
  });

  const { data: goals = [] } = useQuery({
    queryKey: ['health-goals'],
    queryFn: () => db.entities.HealthGoal.list(),
  });

  const { data: wellnessScore } = useQuery({
    queryKey: ['wellness-score'],
    queryFn: async () => {
      const scores = await db.entities.WellnessScore.list();
      return scores[0] || null;
    },
  });

  const { data: vitals = [] } = useQuery({
    queryKey: ['health-vitals'],
    queryFn: () => db.entities.HealthVital.list('-date'),
  });

  const { data: wearableData = [] } = useQuery({
    queryKey: ['wearable-data'],
    queryFn: () => db.entities.WearableData.list('-date'),
  });

  // Check and award badges
  useEffect(() => {
    const checkBadges = async () => {
      const existingTypes = badges.map(b => b.badge_type);
      const streak = calculateStreak();
      const completedGoals = goals.filter(g => g.status === 'completed').length;

      const badgeConfig = [
        { type: 'streak_7', condition: streak >= 7, title: '7 Day Streak', description: 'Consistent for 7 days!', icon: '🔥', rarity: 'common', points: 10 },
        { type: 'streak_30', condition: streak >= 30, title: '30 Day Streak', description: 'One month strong!', icon: '⚡', rarity: 'rare', points: 50 },
        { type: 'streak_100', condition: streak >= 100, title: '100 Day Streak', description: 'Incredible dedication!', icon: '💪', rarity: 'epic', points: 200 },
      ];

      for (const badge of badgeConfig) {
        if (badge.condition && !existingTypes.includes(badge.type)) {
          await db.entities.Badge.create({
            badge_type: badge.type,
            earned_date: new Date().toISOString(),
            title: badge.title,
            description: badge.description,
            icon: badge.icon,
            rarity: badge.rarity,
            points: badge.points
          });
          queryClient.invalidateQueries(['badges']);
        }
      }
    };
    
    if (logs.length > 0 && medications.length > 0) {
      checkBadges();
    }
  }, [logs.length, medications.length, goals.length]);

  // Calculate streak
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

  const lowStockMeds = medications.filter(m => m.quantity && m.quantity < 5);

  const adherenceRate = medications.length > 0 
    ? Math.round((logs.slice(0, 30).length / (medications.length * 30)) * 100) 
    : 0;

  const addToShoppingList = async (medication) => {
    const newList = [...shoppingList, { name: medication.name, dosage: medication.dosage, addedAt: new Date().toISOString() }];
    setShoppingList(newList);
    await db.auth.updateMe({ shopping_list: newList });
  };

  useEffect(() => {
    const checkAlerts = () => {
      const now = new Date();
      const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

      medications.forEach(med => {
        const allTimes = [med.time, ...(med.additional_times || [])];
        
        allTimes.forEach(time => {
          if (time === currentTime && !snoozeTimers[`${med.id}-${time}`]) {
            const alertId = `${med.id}-${time}-${Date.now()}`;
            if (!activeAlerts.find(a => a.medication.id === med.id && a.time === time)) {
              setActiveAlerts(prev => [...prev, { id: alertId, medication: med, time }]);
            }
          }
        });
      });
    };

    const interval = setInterval(checkAlerts, 10000);
    checkAlerts();

    return () => clearInterval(interval);
  }, [medications, snoozeTimers, activeAlerts]);

  const handleDismissAlert = async (alertId, medication) => {
    setActiveAlerts(prev => prev.filter(a => a.id !== alertId));
    
    // Log medication taken
    await db.entities.MedicationLog.create({
      medication_id: medication.id,
      taken_at: new Date().toISOString(),
      scheduled_time: new Date().toTimeString().slice(0, 5)
    });

    // Decrease quantity
    if (medication.quantity && medication.quantity > 0) {
      await db.entities.Medication.update(medication.id, {
        quantity: medication.quantity - 1
      });
    }
  };

  const handleSnoozeAlert = (alert, minutes = 5) => {
    setActiveAlerts(prev => prev.filter(a => a.id !== alert.id));
    const snoozeKey = `${alert.medication.id}-${alert.time}`;
    setSnoozeTimers(prev => ({ ...prev, [snoozeKey]: true }));
    
    setTimeout(() => {
      setSnoozeTimers(prev => {
        const newTimers = { ...prev };
        delete newTimers[snoozeKey];
        return newTimers;
      });
    }, minutes * 60 * 1000);
  };

  const getTodaysSchedule = () => {
    const now = new Date();
    const currentTime = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    
    const todaysMeds = [];
    medications.forEach(med => {
      const allTimes = [med.time, ...(med.additional_times || [])];
      allTimes.forEach(time => {
        todaysMeds.push({ ...med, scheduledTime: time, isPast: time < currentTime });
      });
    });
    
    return todaysMeds.sort((a, b) => a.scheduledTime.localeCompare(b.scheduledTime));
  };

  // Check medical test reminders
  const { data: medicalTests = [] } = useQuery({
    queryKey: ['medical-tests'],
    queryFn: () => db.entities.MedicalTest.filter({ is_active: true }),
  });

  useEffect(() => {
    const checkTestReminders = () => {
      const now = new Date();
      
      medicalTests.forEach(test => {
        const testDate = new Date(test.test_date);
        const dayBefore = new Date(testDate);
        dayBefore.setDate(dayBefore.getDate() - 1);
        
        const timeDiff = testDate.getTime() - now.getTime();
        const hoursDiff = timeDiff / (1000 * 60 * 60);
        
        // Remind 1 day before and every 6 hours on test day
        if ((hoursDiff <= 24 && hoursDiff > 18) || 
            (hoursDiff <= 18 && hoursDiff > 12) ||
            (hoursDiff <= 12 && hoursDiff > 6) ||
            (hoursDiff <= 6 && hoursDiff > 0)) {
          // Show notification
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('Medical Test Reminder', {
              body: `${test.test_name} scheduled for ${testDate.toLocaleDateString()}`,
              icon: '/icon.png'
            });
          }
        }
      });
    };

    const interval = setInterval(checkTestReminders, 60000 * 60); // Check every hour
    checkTestReminders();
    return () => clearInterval(interval);
  }, [medicalTests]);

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  const todaysSchedule = getTodaysSchedule();

  return (
    <div className="min-h-screen bg-gray-50">
      {showScanner && (
        <QRScanner
          onClose={() => setShowScanner(false)}
          onMedicationScanned={(data) => {
            setShowScanner(false);
            window.location.href = createPageUrl('Medications');
          }}
        />
      )}
      
      <AnimatePresence>
        {activeAlerts.map(alert => (
          <MedicationAlert
            key={alert.id}
            medication={alert.medication}
            onDismiss={() => handleDismissAlert(alert.id, alert.medication)}
            onSnooze={(minutes) => handleSnoozeAlert(alert, minutes)}
          />
        ))}
      </AnimatePresence>

      <div className="max-w-5xl mx-auto p-4 md:p-6 space-y-6">
        {/* Header */}
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="bg-gradient-to-br from-pink-500 to-rose-500 p-2.5 rounded-xl rotate-12">
              <PillIcon className="w-7 h-7 text-white -rotate-12" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">{t('mediAlert')}</h1>
              <p className="text-xs text-gray-600">{t('smartCompanion')}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button 
              onClick={() => setShowScanner(true)}
              className="bg-indigo-600 hover:bg-indigo-700 text-white w-full"
            >
              <ScanLine className="w-4 h-4 mr-1" />
              <span className="text-sm">{t('scan')}</span>
            </Button>
            <Link to={createPageUrl('Medications')} className="w-full">
              <Button className="bg-blue-600 hover:bg-blue-700 text-white w-full">
                <Plus className="w-4 h-4 mr-1" />
                <span className="text-sm">{t('addManually')}</span>
              </Button>
            </Link>
          </div>
        </div>

        {/* Streak Card */}
        <Card className="bg-gradient-to-r from-orange-500 via-pink-500 to-purple-600 text-white border-none p-4 md:p-6 relative overflow-hidden">
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3">
              <Flame className="w-10 h-10 md:w-12 md:h-12 flex-shrink-0" />
              <div>
                <div className="text-3xl md:text-4xl font-bold">{calculateStreak()}<span className="text-xl md:text-2xl ml-1">{t('days')}</span></div>
                <div className="text-xs md:text-sm opacity-90 flex items-center gap-1">
                  <span className="text-base md:text-lg">{calculateStreak() > 0 ? '🔥' : '⭕'}</span> 
                  {calculateStreak() > 0 ? t('keepGoing') : t('startToday')}
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="text-center">
                <Award className="w-4 h-4 mx-auto mb-1" />
                <div className="text-xs opacity-90">{t('best')}</div>
                <div className="text-base font-bold">0</div>
              </div>
              <div className="text-center">
                <Zap className="w-4 h-4 mx-auto mb-1" />
                <div className="text-xs opacity-90">{t('total')}</div>
                <div className="text-base font-bold">0</div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs">
            <div>{t('current')}: <span className="font-semibold">0</span></div>
            <div>{t('next')}: <span className="font-semibold">7 ⚡</span></div>
          </div>

          <div className="absolute -bottom-6 -right-6 w-32 h-32 bg-white/10 rounded-full blur-2xl"></div>
        </Card>

        {/* AI Proactive Check-In */}
        <ProactiveCheckIn 
          medications={medications}
          logs={logs}
          goals={goals}
          vitals={vitals}
          wearableData={wearableData}
        />

        {/* Wellness Score */}
        {wellnessScore && (
          <WellnessScoreCard 
            score={wellnessScore}
            badges={badges.length}
            goals={goals.filter(g => g.status === 'completed').length}
          />
        )}

        {/* Motivational Coach */}
        <MotivationalCoach 
          adherenceRate={adherenceRate}
          streak={calculateStreak()}
          recentTrend="improving"
        />

        {/* Low Stock Alerts */}
        {lowStockMeds.length > 0 && (
          <div className="space-y-3">
            {lowStockMeds.map(med => (
              <LowStockAlert key={med.id} medication={med} onAddToList={addToShoppingList} />
            ))}
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
          <Card className="p-3 md:p-4 bg-red-50 border-red-100">
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-xs font-medium text-gray-700">{t('expired')}</h3>
              <AlertTriangle className="w-4 h-4 text-red-500" />
            </div>
            <div className="text-xl font-bold text-red-600">0</div>
          </Card>

          <Card className="p-3 md:p-4 bg-orange-50 border-orange-100">
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-xs font-medium text-gray-700">{t('expiring')}</h3>
              <Calendar className="w-4 h-4 text-orange-500" />
            </div>
            <div className="text-xl font-bold text-orange-600">0</div>
          </Card>

          <Card className="p-3 md:p-4 bg-yellow-50 border-yellow-100">
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-xs font-medium text-gray-700">{t('lowStock')}</h3>
              <TrendingDown className="w-4 h-4 text-yellow-600" />
            </div>
            <div className="text-xl font-bold text-yellow-600">{lowStockMeds.length}</div>
          </Card>

          <Card className="p-3 md:p-4 bg-blue-50 border-blue-100">
            <div className="flex items-center justify-between mb-1">
              <h3 className="text-xs font-medium text-gray-700">{t('totalMeds')}</h3>
              <PillIcon className="w-4 h-4 text-blue-600" />
            </div>
            <div className="text-xl font-bold text-blue-600">{medications.length}</div>
          </Card>
        </div>

        {/* Badges Preview */}
        {badges.length > 0 && (
          <Card className="p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-yellow-600" />
                <h2 className="text-xl font-semibold">{t('recentAchievements')}</h2>
              </div>
              <Link to={createPageUrl('Reports')}>
                <Button variant="ghost" size="sm">{t('viewAll')}</Button>
              </Link>
            </div>
            <div className="flex gap-4 overflow-x-auto">
              {badges.slice(0, 4).map((badge) => (
                <div key={badge.id} className="flex-shrink-0 text-center p-4 bg-gradient-to-br from-yellow-50 to-orange-50 rounded-lg border border-yellow-200 min-w-[150px]">
                  <Award className="w-10 h-10 text-yellow-600 mx-auto mb-2" />
                  <h3 className="font-semibold text-sm">{badge.title}</h3>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Today's Schedule */}
        <Card className="p-6">
          <div className="flex items-center gap-2 mb-4">
            <div className="bg-blue-100 p-2 rounded-lg">
              <Calendar className="w-5 h-5 text-blue-600" />
            </div>
            <h2 className="text-xl font-semibold">{t('todaysSchedule')}</h2>
          </div>

          {todaysSchedule.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              {t('noMedsScheduled')}
            </div>
          ) : (
            <div className="space-y-3">
              {todaysSchedule.map((item, idx) => (
                <div 
                  key={idx}
                  className={`flex items-center justify-between p-4 rounded-lg border ${
                    item.isPast ? 'bg-gray-50 border-gray-200' : 'bg-blue-50 border-blue-200'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${item.isPast ? 'bg-gray-400' : 'bg-blue-500'}`} />
                    <div>
                      <h4 className="font-semibold">{item.name}</h4>
                      <p className="text-sm text-gray-600">{item.dosage}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold">{item.scheduledTime}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Quick Actions */}
        <div>
          <h2 className="text-base font-semibold mb-4">{t('quickActions')}</h2>
          <div className="grid grid-cols-2 gap-3 md:gap-4">
            <Link to={createPageUrl('Medications')}>
              <Card className="p-4 hover:shadow-md transition-shadow cursor-pointer">
                <PillIcon className="w-5 h-5 text-blue-600 mb-2" />
                <h3 className="font-semibold text-sm mb-1">{t('viewMedicines')}</h3>
                <p className="text-xs text-gray-600">{t('manageCollection')}</p>
              </Card>
            </Link>

            <Link to={createPageUrl('FamilyDashboard')}>
              <Card className="p-4 hover:shadow-md transition-shadow cursor-pointer">
                <Users className="w-5 h-5 text-purple-600 mb-2" />
                <h3 className="font-semibold text-sm mb-1">{t('family')}</h3>
                <p className="text-xs text-gray-600">{t('manageCaregivers')}</p>
              </Card>
            </Link>

            <Link to={createPageUrl('MedicalTests')}>
              <Card className="p-4 hover:shadow-md transition-shadow cursor-pointer">
                <Calendar className="w-5 h-5 text-orange-600 mb-2" />
                <h3 className="font-semibold text-sm mb-1">{t('tests')}</h3>
                <p className="text-xs text-gray-600">{t('scheduleTrack')}</p>
              </Card>
            </Link>

            <Card 
              className="p-4 hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => setShowScanner(true)}
            >
              <ScanLine className="w-5 h-5 text-indigo-600 mb-2" />
              <h3 className="font-semibold text-sm mb-1">{t('scan')}</h3>
              <p className="text-xs text-gray-600">{t('addViaCamera')}</p>
            </Card>

          </div>
        </div>
      </div>
    </div>
  );
}