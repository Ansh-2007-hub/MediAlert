import React from 'react';
import { Card } from "@/components/ui/card";
import { Trophy, Medal, Award } from 'lucide-react';

export default function Leaderboard({ users, currentUserEmail }) {
  const sortedUsers = [...users].sort((a, b) => b.total_points - a.total_points);

  const getMedalIcon = (position) => {
    if (position === 0) return <Trophy className="w-5 h-5 text-yellow-500" />;
    if (position === 1) return <Medal className="w-5 h-5 text-gray-400" />;
    if (position === 2) return <Award className="w-5 h-5 text-orange-600" />;
    return null;
  };

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2 mb-4">
        <Trophy className="w-5 h-5 text-yellow-500" />
        <h2 className="text-xl font-semibold">Leaderboard</h2>
      </div>

      <div className="space-y-2">
        {sortedUsers.map((user, index) => (
          <div
            key={user.email}
            className={`flex items-center justify-between p-4 rounded-lg ${
              user.email === currentUserEmail
                ? 'bg-indigo-50 border-2 border-indigo-300'
                : 'bg-gray-50'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="w-8 text-center font-bold text-gray-600">
                {index < 3 ? getMedalIcon(index) : `#${index + 1}`}
              </div>
              <div>
                <div className="font-semibold">
                  {user.name || user.email}
                  {user.email === currentUserEmail && (
                    <span className="ml-2 text-xs text-indigo-600 font-normal">(You)</span>
                  )}
                </div>
                <div className="text-xs text-gray-600">{user.rank}</div>
              </div>
            </div>
            <div className="text-right">
              <div className="font-bold text-lg">{user.total_points}</div>
              <div className="text-xs text-gray-600">points</div>
            </div>
          </div>
        ))}
      </div>

      {sortedUsers.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          No leaderboard data yet. Complete goals and earn badges to compete!
        </div>
      )}
    </Card>
  );
}