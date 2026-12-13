import React from 'react';
import { Card } from "@/components/ui/card";
import { Trophy, Star, Target, TrendingUp } from 'lucide-react';
import { Progress } from "@/components/ui/progress";

export default function WellnessScoreCard({ score, badges, goals }) {
  const getRankColor = (rank) => {
    const colors = {
      'Beginner': 'from-gray-400 to-gray-600',
      'Bronze': 'from-orange-400 to-orange-600',
      'Silver': 'from-gray-300 to-gray-500',
      'Gold': 'from-yellow-400 to-yellow-600',
      'Platinum': 'from-cyan-400 to-cyan-600',
      'Diamond': 'from-purple-400 to-purple-600'
    };
    return colors[rank] || colors['Beginner'];
  };

  const getNextLevel = (level) => {
    return level * 100; // 100 points per level
  };

  const progressToNextLevel = ((score.total_points % getNextLevel(score.level)) / getNextLevel(score.level)) * 100;

  return (
    <Card className="p-6 bg-gradient-to-br from-indigo-50 to-purple-50 border-2 border-indigo-200">
      <div className="flex items-start justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Wellness Score</h2>
          <p className="text-sm text-gray-600">Track your health journey</p>
        </div>
        <div className={`px-4 py-2 bg-gradient-to-r ${getRankColor(score.rank)} text-white rounded-full font-bold text-sm`}>
          {score.rank}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="text-center p-4 bg-white rounded-lg shadow-sm">
          <Star className="w-6 h-6 text-yellow-500 mx-auto mb-2" />
          <div className="text-2xl font-bold text-gray-900">{score.total_points}</div>
          <div className="text-xs text-gray-600">Total Points</div>
        </div>

        <div className="text-center p-4 bg-white rounded-lg shadow-sm">
          <Trophy className="w-6 h-6 text-orange-500 mx-auto mb-2" />
          <div className="text-2xl font-bold text-gray-900">{badges}</div>
          <div className="text-xs text-gray-600">Badges</div>
        </div>

        <div className="text-center p-4 bg-white rounded-lg shadow-sm">
          <Target className="w-6 h-6 text-green-500 mx-auto mb-2" />
          <div className="text-2xl font-bold text-gray-900">{goals}</div>
          <div className="text-xs text-gray-600">Goals Done</div>
        </div>

        <div className="text-center p-4 bg-white rounded-lg shadow-sm">
          <TrendingUp className="w-6 h-6 text-blue-500 mx-auto mb-2" />
          <div className="text-2xl font-bold text-gray-900">{score.level}</div>
          <div className="text-xs text-gray-600">Level</div>
        </div>
      </div>

      <div>
        <div className="flex justify-between text-sm mb-2">
          <span className="text-gray-600">Progress to Level {score.level + 1}</span>
          <span className="font-semibold text-gray-900">{Math.round(progressToNextLevel)}%</span>
        </div>
        <Progress value={progressToNextLevel} className="h-3" />
        <div className="text-xs text-gray-500 mt-1">
          {getNextLevel(score.level) - (score.total_points % getNextLevel(score.level))} points to next level
        </div>
      </div>
    </Card>
  );
}