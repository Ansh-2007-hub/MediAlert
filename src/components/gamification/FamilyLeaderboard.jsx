const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React from 'react';
import { Card } from "@/components/ui/card";
import { Trophy, Medal, Award, TrendingUp, Flame } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';

export default function FamilyLeaderboard() {
  const { data: currentUser } = useQuery({
    queryKey: ['current-user'],
    queryFn: () => db.auth.me(),
  });

  const { data: allUsers = [] } = useQuery({
    queryKey: ['all-users-wellness'],
    queryFn: async () => {
      const users = await db.entities.User.list();
      const scores = await db.entities.WellnessScore.list();
      const badges = await db.entities.Badge.list();
      
      return users.map(user => {
        const userScore = scores.find(s => s.created_by === user.email);
        const userBadges = badges.filter(b => b.created_by === user.email);
        return {
          ...user,
          total_points: userScore?.total_points || 0,
          current_streak: userScore?.current_streak || 0,
          badges_earned: userBadges.length,
          level: userScore?.level || 1
        };
      }).sort((a, b) => b.total_points - a.total_points);
    },
  });

  const getMedalIcon = (rank) => {
    if (rank === 0) return <Trophy className="w-5 h-5 text-yellow-500" />;
    if (rank === 1) return <Medal className="w-5 h-5 text-gray-400" />;
    if (rank === 2) return <Award className="w-5 h-5 text-orange-600" />;
    return <span className="text-sm font-semibold text-gray-500">#{rank + 1}</span>;
  };

  return (
    <Card className="p-6 bg-gradient-to-br from-purple-50 to-pink-50">
      <div className="flex items-center gap-2 mb-6">
        <Trophy className="w-6 h-6 text-yellow-600" />
        <h2 className="text-2xl font-bold">Family & Friends Leaderboard</h2>
      </div>

      <div className="space-y-3">
        {allUsers.length === 0 ? (
          <p className="text-sm text-gray-500 text-center py-8">
            Start earning points to appear on the leaderboard!
          </p>
        ) : (
          allUsers.map((user, index) => {
            const isCurrentUser = user.email === currentUser?.email;
            
            return (
              <div 
                key={user.id} 
                className={`flex items-center justify-between p-4 rounded-lg border-2 transition-all ${
                  isCurrentUser 
                    ? 'border-blue-500 bg-blue-50 shadow-md' 
                    : index === 0 
                    ? 'border-yellow-400 bg-yellow-50 shadow-md' 
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 flex items-center justify-center text-2xl">
                    {getMedalIcon(index)}
                  </div>
                  <div>
                    <h3 className="font-semibold text-lg">
                      {user.full_name} {isCurrentUser && <span className="text-sm text-blue-600 font-bold">(You)</span>}
                    </h3>
                    <div className="flex gap-4 text-sm text-gray-600 mt-1">
                      <div className="flex items-center gap-1">
                        <Trophy className="w-4 h-4 text-yellow-600" />
                        <span className="font-semibold">{user.total_points}</span> pts
                      </div>
                      <div className="flex items-center gap-1">
                        <Flame className="w-4 h-4 text-orange-600" />
                        <span className="font-semibold">{user.current_streak}</span> days
                      </div>
                      <div className="flex items-center gap-1">
                        <Award className="w-4 h-4 text-purple-600" />
                        <span className="font-semibold">{user.badges_earned}</span> badges
                      </div>
                    </div>
                  </div>
                </div>
                <div className="text-3xl font-bold text-gray-300">
                  #{index + 1}
                </div>
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
}