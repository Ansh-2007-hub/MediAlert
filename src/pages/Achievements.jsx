const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React from 'react';

import { useQuery } from '@tanstack/react-query';
import { Card } from "@/components/ui/card";
import WellnessScoreCard from '../components/gamification/WellnessScoreCard';
import Leaderboard from '../components/gamification/Leaderboard';
import FamilyLeaderboard from '../components/gamification/FamilyLeaderboard';
import { Award } from 'lucide-react';

export default function Achievements() {
  const { data: wellnessScore } = useQuery({
    queryKey: ['wellness-score'],
    queryFn: async () => {
      const scores = await db.entities.WellnessScore.list();
      if (scores.length === 0) {
        const newScore = await db.entities.WellnessScore.create({
          total_points: 0,
          current_streak: 0,
          best_streak: 0,
          badges_earned: 0,
          goals_completed: 0,
          level: 1,
          rank: 'Beginner'
        });
        return newScore;
      }
      return scores[0];
    },
  });

  const { data: allScores = [] } = useQuery({
    queryKey: ['all-wellness-scores'],
    queryFn: () => db.entities.WellnessScore.list(),
  });

  const { data: user } = useQuery({
    queryKey: ['current-user'],
    queryFn: () => db.auth.me(),
  });

  const { data: badges = [] } = useQuery({
    queryKey: ['badges'],
    queryFn: () => db.entities.Badge.list('-earned_date'),
  });

  const { data: goals = [] } = useQuery({
    queryKey: ['health-goals'],
    queryFn: () => db.entities.HealthGoal.list(),
  });

  const leaderboardData = allScores.map(score => ({
    email: score.created_by,
    name: score.created_by,
    total_points: score.total_points,
    rank: score.rank
  }));

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 to-indigo-50 p-4">
      <div className="max-w-6xl mx-auto space-y-4">
        <div>
          <h1 className="text-2xl font-bold">Achievements & Leaderboard</h1>
          <p className="text-sm text-gray-600 mt-1">Track your wellness journey and compete with others</p>
        </div>

        {wellnessScore && (
          <WellnessScoreCard 
            score={wellnessScore}
            badges={badges.length}
            goals={goals.filter(g => g.status === 'completed').length}
          />
        )}

        <FamilyLeaderboard />

        <div className="grid md:grid-cols-2 gap-4">
          <Leaderboard users={leaderboardData} currentUserEmail={user?.email} />

          <Card className="p-6">
            <div className="flex items-center gap-2 mb-4">
              <Award className="w-5 h-5 text-yellow-600" />
              <h2 className="text-xl font-semibold">Recent Badges</h2>
            </div>
            <div className="space-y-2">
              {badges.slice(0, 5).map((badge) => (
                <div key={badge.id} className="flex items-center justify-between p-3 bg-gradient-to-br from-yellow-50 to-orange-50 rounded-lg border border-yellow-200">
                  <div>
                    <h3 className="font-semibold text-sm">{badge.title}</h3>
                    <p className="text-xs text-gray-600">{badge.description}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-lg">{badge.icon || '🏆'}</div>
                    <div className="text-xs text-gray-600">+{badge.points}pts</div>
                  </div>
                </div>
              ))}
              {badges.length === 0 && (
                <p className="text-sm text-gray-500 text-center py-4">No badges earned yet</p>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}