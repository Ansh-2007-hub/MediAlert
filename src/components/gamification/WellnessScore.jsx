import React from 'react';
import { Card } from "@/components/ui/card";
import { Trophy, TrendingUp, Flame, Target } from 'lucide-react';

export default function WellnessScore({ badges, streak, adherenceRate, goalsCompleted }) {
  const totalPoints = badges.reduce((sum, b) => sum + (b.points || 0), 0);
  const streakBonus = streak * 2;
  const adherenceBonus = Math.floor(adherenceRate / 10) * 5;
  const goalBonus = goalsCompleted * 25;
  
  const wellnessScore = totalPoints + streakBonus + adherenceBonus + goalBonus;
  
  const getScoreLevel = (score) => {
    if (score >= 1000) return { level: 'Master', color: 'from-purple-500 to-pink-600', icon: '👑' };
    if (score >= 500) return { level: 'Expert', color: 'from-blue-500 to-cyan-600', icon: '⭐' };
    if (score >= 250) return { level: 'Advanced', color: 'from-green-500 to-emerald-600', icon: '🌟' };
    if (score >= 100) return { level: 'Intermediate', color: 'from-yellow-500 to-orange-600', icon: '✨' };
    return { level: 'Beginner', color: 'from-gray-500 to-gray-600', icon: '🌱' };
  };
  
  const scoreLevel = getScoreLevel(wellnessScore);
  
  return (
    <Card className={`p-6 bg-gradient-to-br ${scoreLevel.color} text-white`}>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-2xl font-bold flex items-center gap-2">
            <span>{scoreLevel.icon}</span>
            Wellness Score
          </h2>
          <p className="text-sm opacity-90">{scoreLevel.level} Level</p>
        </div>
        <Trophy className="w-12 h-12 opacity-80" />
      </div>
      
      <div className="text-5xl font-bold mb-6">{wellnessScore}</div>
      
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white/20 backdrop-blur-sm rounded-lg p-3">
          <div className="flex items-center gap-2 mb-1">
            <Trophy className="w-4 h-4" />
            <span className="text-xs opacity-90">Badge Points</span>
          </div>
          <div className="text-xl font-bold">{totalPoints}</div>
        </div>
        
        <div className="bg-white/20 backdrop-blur-sm rounded-lg p-3">
          <div className="flex items-center gap-2 mb-1">
            <Flame className="w-4 h-4" />
            <span className="text-xs opacity-90">Streak Bonus</span>
          </div>
          <div className="text-xl font-bold">{streakBonus}</div>
        </div>
        
        <div className="bg-white/20 backdrop-blur-sm rounded-lg p-3">
          <div className="flex items-center gap-2 mb-1">
            <TrendingUp className="w-4 h-4" />
            <span className="text-xs opacity-90">Adherence</span>
          </div>
          <div className="text-xl font-bold">{adherenceBonus}</div>
        </div>
        
        <div className="bg-white/20 backdrop-blur-sm rounded-lg p-3">
          <div className="flex items-center gap-2 mb-1">
            <Target className="w-4 h-4" />
            <span className="text-xs opacity-90">Goals</span>
          </div>
          <div className="text-xl font-bold">{goalBonus}</div>
        </div>
      </div>
    </Card>
  );
}