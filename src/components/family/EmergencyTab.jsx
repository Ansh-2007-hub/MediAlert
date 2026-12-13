const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useState } from 'react';
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Phone, Mail, AlertTriangle, Plus, Trash2 } from 'lucide-react';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Switch } from "@/components/ui/switch";

export default function EmergencyTab({ emergencyContacts, familyMembers }) {
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    relationship: '',
    notify_for_critical_alerts: true,
    notify_for_missed_meds: true,
    is_primary: false
  });

  const queryClient = useQueryClient();

  const createContact = useMutation({
    mutationFn: (data) => db.entities.EmergencyContact.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['emergency-contacts']);
      setShowForm(false);
      setFormData({ name: '', phone: '', email: '', relationship: '', notify_for_critical_alerts: true, notify_for_missed_meds: true, is_primary: false });
    },
  });

  const deleteContact = useMutation({
    mutationFn: (id) => db.entities.EmergencyContact.delete(id),
    onSuccess: () => queryClient.invalidateQueries(['emergency-contacts']),
  });

  const createFamilyMember = useMutation({
    mutationFn: (data) => db.entities.FamilyMember.create(data),
    onSuccess: () => queryClient.invalidateQueries(['family-members']),
  });

  const deleteFamilyMember = useMutation({
    mutationFn: (id) => db.entities.FamilyMember.delete(id),
    onSuccess: () => queryClient.invalidateQueries(['family-members']),
  });

  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-base font-semibold mb-2">Emergency Contacts</h3>
        <Button onClick={() => setShowForm(!showForm)} size="sm" className="mb-3">
          <Plus className="w-3 h-3 mr-1" />
          Add Contact
        </Button>

        {showForm && (
          <Card className="p-4 mb-3">
            <form onSubmit={(e) => { e.preventDefault(); createContact.mutate(formData); }} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">Name *</Label>
                  <Input value={formData.name} onChange={(e) => setFormData({...formData, name: e.target.value})} required className="text-sm" />
                </div>
                <div>
                  <Label className="text-xs">Phone *</Label>
                  <Input value={formData.phone} onChange={(e) => setFormData({...formData, phone: e.target.value})} required className="text-sm" />
                </div>
                <div>
                  <Label className="text-xs">Email</Label>
                  <Input type="email" value={formData.email} onChange={(e) => setFormData({...formData, email: e.target.value})} className="text-sm" />
                </div>
                <div>
                  <Label className="text-xs">Relationship</Label>
                  <Input value={formData.relationship} onChange={(e) => setFormData({...formData, relationship: e.target.value})} className="text-sm" />
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-xs">Critical Alerts</Label>
                  <Switch checked={formData.notify_for_critical_alerts} onCheckedChange={(val) => setFormData({...formData, notify_for_critical_alerts: val})} />
                </div>
                <div className="flex items-center justify-between">
                  <Label className="text-xs">Missed Meds</Label>
                  <Switch checked={formData.notify_for_missed_meds} onCheckedChange={(val) => setFormData({...formData, notify_for_missed_meds: val})} />
                </div>
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={() => setShowForm(false)} size="sm" className="flex-1">Cancel</Button>
                <Button type="submit" size="sm" className="flex-1">Add</Button>
              </div>
            </form>
          </Card>
        )}

        <div className="space-y-2">
          {emergencyContacts.map(contact => (
            <Card key={contact.id} className="p-3">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h4 className="font-semibold text-sm">{contact.name}</h4>
                  <div className="flex items-center gap-3 text-xs text-gray-600 mt-1">
                    <div className="flex items-center gap-1">
                      <Phone className="w-3 h-3" />
                      {contact.phone}
                    </div>
                    {contact.email && (
                      <div className="flex items-center gap-1">
                        <Mail className="w-3 h-3" />
                        {contact.email}
                      </div>
                    )}
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => deleteContact.mutate(contact.id)}>
                  <Trash2 className="w-3 h-3 text-red-500" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>

      <div>
        <h3 className="text-base font-semibold mb-2">Family Members</h3>
        <div className="space-y-2">
          {familyMembers.map(member => (
            <Card key={member.id} className="p-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-semibold text-sm">{member.name}</h4>
                  <p className="text-xs text-gray-600">{member.relationship} • {member.mobile_number}</p>
                </div>
                <Button variant="ghost" size="sm" onClick={() => deleteFamilyMember.mutate(member.id)}>
                  <Trash2 className="w-3 h-3 text-red-500" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}