const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useState } from 'react';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Apple, Plus, Camera, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

export default function NutritionTracker() {
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    meal_type: 'breakfast',
    food_items: [''],
    calories: 0,
    notes: ''
  });
  const queryClient = useQueryClient();

  const { data: entries = [] } = useQuery({
    queryKey: ['diet-entries'],
    queryFn: () => db.entities.DietEntry.list('-date'),
  });

  const createMutation = useMutation({
    mutationFn: (data) => db.entities.DietEntry.create({
      ...data,
      date: new Date().toISOString()
    }),
    onSuccess: () => {
      queryClient.invalidateQueries(['diet-entries']);
      setShowForm(false);
      setFormData({ meal_type: 'breakfast', food_items: [''], calories: 0, notes: '' });
      toast.success('Meal logged');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => db.entities.DietEntry.delete(id),
    onSuccess: () => queryClient.invalidateQueries(['diet-entries']),
  });

  const handleAddFoodItem = () => {
    setFormData({ ...formData, food_items: [...formData.food_items, ''] });
  };

  const handleFoodItemChange = (index, value) => {
    const newItems = [...formData.food_items];
    newItems[index] = value;
    setFormData({ ...formData, food_items: newItems });
  };

  const handleSubmit = () => {
    const validItems = formData.food_items.filter(item => item.trim());
    if (validItems.length === 0) {
      toast.error('Add at least one food item');
      return;
    }
    createMutation.mutate({ ...formData, food_items: validItems });
  };

  const todaysEntries = entries.filter(e => 
    new Date(e.date).toDateString() === new Date().toDateString()
  );

  const totalCalories = todaysEntries.reduce((sum, e) => sum + (e.calories || 0), 0);

  return (
    <div className="space-y-6">
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-xl font-bold">Today's Nutrition</h2>
            <p className="text-sm text-gray-600">Track your daily food intake</p>
          </div>
          <Button onClick={() => setShowForm(!showForm)} className="bg-green-600">
            <Plus className="w-4 h-4 mr-2" />
            Log Meal
          </Button>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="p-4 bg-green-50 rounded-lg">
            <p className="text-sm text-gray-600">Total Calories</p>
            <p className="text-2xl font-bold text-green-600">{totalCalories}</p>
          </div>
          <div className="p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-gray-600">Meals Logged</p>
            <p className="text-2xl font-bold text-blue-600">{todaysEntries.length}</p>
          </div>
        </div>

        {showForm && (
          <div className="space-y-4 p-4 bg-gray-50 rounded-lg">
            <div>
              <Label>Meal Type</Label>
              <Select value={formData.meal_type} onValueChange={(v) => setFormData({ ...formData, meal_type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="breakfast">Breakfast</SelectItem>
                  <SelectItem value="lunch">Lunch</SelectItem>
                  <SelectItem value="dinner">Dinner</SelectItem>
                  <SelectItem value="snack">Snack</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label>Food Items</Label>
              {formData.food_items.map((item, idx) => (
                <Input
                  key={idx}
                  value={item}
                  onChange={(e) => handleFoodItemChange(idx, e.target.value)}
                  placeholder="e.g., Grilled chicken, Brown rice"
                  className="mb-2"
                />
              ))}
              <Button size="sm" variant="outline" onClick={handleAddFoodItem}>
                <Plus className="w-4 h-4 mr-1" />
                Add Item
              </Button>
            </div>

            <div>
              <Label>Calories (optional)</Label>
              <Input
                type="number"
                value={formData.calories}
                onChange={(e) => setFormData({ ...formData, calories: parseInt(e.target.value) || 0 })}
                placeholder="Estimated calories"
              />
            </div>

            <div>
              <Label>Notes</Label>
              <Input
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                placeholder="How did you feel after eating?"
              />
            </div>

            <div className="flex gap-2">
              <Button onClick={() => setShowForm(false)} variant="outline" className="flex-1">Cancel</Button>
              <Button onClick={handleSubmit} className="flex-1 bg-green-600">Save Meal</Button>
            </div>
          </div>
        )}
      </Card>

      <div className="space-y-3">
        {todaysEntries.map((entry) => (
          <Card key={entry.id} className="p-4">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-green-100 p-2 rounded-lg">
                  <Apple className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <h3 className="font-semibold capitalize">{entry.meal_type}</h3>
                  <p className="text-sm text-gray-600">{entry.food_items.join(', ')}</p>
                  {entry.calories > 0 && (
                    <p className="text-xs text-gray-500 mt-1">{entry.calories} calories</p>
                  )}
                </div>
              </div>
              <Button size="sm" variant="ghost" onClick={() => deleteMutation.mutate(entry.id)}>
                <Trash2 className="w-4 h-4 text-red-600" />
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}