import React from 'react';
import { Card } from "@/components/ui/card";
import { Award, Star, Trophy, Zap } from 'lucide-react';

export default function BadgeDisplay({ badges }) {
  const rarityConfig = {
    common: { bg: 'bg-gray-100', text: 'text-gray-700', border: 'border-gray-300' },
    rare: { bg: 'bg-blue-100', text: 'text-blue-700', border: 'border-blue-300' },
    epic: { bg: 'bg-purple-100', text: 'text-purple-700', border: 'border-purple-300' },
    legendary: { bg: 'bg-yellow-100', text: 'text-yellow-700', border: 'border-yellow-300' }
  };

  const totalPoints = badges.reduce((sum, b) => sum + (b.points || 0), 0);

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold">Your Achievements</h2>
          <p className="text-gray-600">Badges earned: {badges.length}</p>
        </div>
        <div className="text-right">
          <div className="flex items-center gap-2 text-yellow-600">
            <Star className="w-6 h-6 fill-yellow-600" />
            <span className="text-2xl font-bold">{totalPoints}</span>
          </div>
          <p className="text-sm text-gray-600">Total Points</p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {badges.map((badge) => {
          const config = rarityConfig[badge.rarity] || rarityConfig.common;
          return (
            <div
              key={badge.id}
              className={`p-4 rounded-lg border-2 ${config.bg} ${config.border} text-center transition-transform hover:scale-105`}
            >
              <div className="text-4xl mb-2">{badge.icon || '🏆'}</div>
              <h3 className="font-bold text-sm mb-1">{badge.title}</h3>
              <p className="text-xs text-gray-600 mb-2">{badge.description}</p>
              <div className="flex items-center justify-center gap-1 text-xs">
                <Zap className="w-3 h-3 text-yellow-600" />
                <span className="font-semibold">{badge.points} pts</span>
              </div>
              <span className={`text-xs ${config.text} font-semibold uppercase mt-2 block`}>
                {badge.rarity}
              </span>
            </div>
          );
        })}
      </div>

      {badges.length === 0 && (
        <div className="text-center py-12 text-gray-500">
          <Trophy className="w-16 h-16 mx-auto mb-4 text-gray-300" />
          <p>No badges yet. Keep using the app to earn achievements!</p>
        </div>
      )}
    </Card>
  );
}