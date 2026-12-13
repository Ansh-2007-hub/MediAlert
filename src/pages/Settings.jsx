const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useState, useEffect } from 'react';

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Bell, Volume2, Moon, Save } from 'lucide-react';
import { toast } from 'sonner';

export default function Settings() {
  const queryClient = useQueryClient();

  const { data: settings = [] } = useQuery({
    queryKey: ['notification-settings'],
    queryFn: () => db.entities.NotificationSettings.list(),
  });

  const currentSettings = settings[0] || {
    medication_alarm_sound: 'alarm',
    low_stock_sound: 'alert',
    test_reminder_sound: 'reminder',
    quiet_hours_enabled: false,
    quiet_hours_start: '22:00',
    quiet_hours_end: '07:00',
  };

  const [formData, setFormData] = useState(currentSettings);

  useEffect(() => {
    if (settings[0]) {
      setFormData(settings[0]);
    }
  }, [settings]);

  const saveMutation = useMutation({
    mutationFn: async (data) => {
      if (settings[0]) {
        return db.entities.NotificationSettings.update(settings[0].id, data);
      } else {
        return db.entities.NotificationSettings.create(data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['notification-settings']);
      toast.success('Settings saved successfully!');
    },
  });

  const handleSave = () => {
    saveMutation.mutate(formData);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-cyan-50 to-blue-50 p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
          <p className="text-gray-600 mt-1">Customize your notification preferences</p>
        </div>

        <Card className="p-6">
          <div className="flex items-center gap-2 mb-6">
            <Volume2 className="w-5 h-5 text-blue-600" />
            <h2 className="text-xl font-semibold">Notification Sounds</h2>
          </div>

          <div className="space-y-6">
            <div>
              <Label className="mb-2 block">Medication Alarm Sound</Label>
              <Select
                value={formData.medication_alarm_sound}
                onValueChange={(value) => setFormData({ ...formData, medication_alarm_sound: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="alarm">Alarm (Loud)</SelectItem>
                  <SelectItem value="chime">Chime (Medium)</SelectItem>
                  <SelectItem value="bell">Bell (Soft)</SelectItem>
                  <SelectItem value="gentle">Gentle (Very Soft)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="mb-2 block">Low Stock Alert Sound</Label>
              <Select
                value={formData.low_stock_sound}
                onValueChange={(value) => setFormData({ ...formData, low_stock_sound: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="alert">Alert</SelectItem>
                  <SelectItem value="ding">Ding</SelectItem>
                  <SelectItem value="soft">Soft Beep</SelectItem>
                  <SelectItem value="none">None (Silent)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label className="mb-2 block">Test Reminder Sound</Label>
              <Select
                value={formData.test_reminder_sound}
                onValueChange={(value) => setFormData({ ...formData, test_reminder_sound: value })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="reminder">Reminder</SelectItem>
                  <SelectItem value="bell">Bell</SelectItem>
                  <SelectItem value="chime">Chime</SelectItem>
                  <SelectItem value="none">None (Silent)</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </Card>

        <Card className="p-6">
          <div className="flex items-center gap-2 mb-6">
            <Moon className="w-5 h-5 text-purple-600" />
            <h2 className="text-xl font-semibold">Quiet Hours</h2>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <Label>Enable Quiet Hours</Label>
                <p className="text-sm text-gray-600">Suppress non-critical notifications during set times</p>
              </div>
              <Switch
                checked={formData.quiet_hours_enabled}
                onCheckedChange={(checked) => setFormData({ ...formData, quiet_hours_enabled: checked })}
              />
            </div>

            {formData.quiet_hours_enabled && (
              <div className="grid md:grid-cols-2 gap-4 pt-4">
                <div>
                  <Label className="mb-2 block">Start Time</Label>
                  <input
                    type="time"
                    value={formData.quiet_hours_start}
                    onChange={(e) => setFormData({ ...formData, quiet_hours_start: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
                <div>
                  <Label className="mb-2 block">End Time</Label>
                  <input
                    type="time"
                    value={formData.quiet_hours_end}
                    onChange={(e) => setFormData({ ...formData, quiet_hours_end: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
              </div>
            )}
          </div>
        </Card>

        <Button onClick={handleSave} className="w-full bg-blue-600 hover:bg-blue-700" disabled={saveMutation.isPending}>
          <Save className="w-4 h-4 mr-2" />
          {saveMutation.isPending ? 'Saving...' : 'Save Settings'}
        </Button>
      </div>
    </div>
  );
}