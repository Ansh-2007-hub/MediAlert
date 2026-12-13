const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useState, useRef, useEffect } from 'react';

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Send, MessageCircle, FileText, Pill } from 'lucide-react';
import { toast } from 'sonner';

export default function VideoChat({ appointment, isDoctor = false }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    const existingMessages = appointment.chat_messages || [];
    setMessages(existingMessages);
  }, [appointment]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = async (type = 'text', content = input) => {
    if (!content.trim() && type === 'text') return;

    const user = await db.auth.me();
    const message = {
      sender: isDoctor ? 'doctor' : 'patient',
      sender_name: isDoctor ? appointment.doctor_name : user.full_name,
      type,
      content,
      timestamp: new Date().toISOString()
    };

    const updatedMessages = [...messages, message];
    setMessages(updatedMessages);

    await db.entities.DoctorAppointment.update(appointment.id, {
      chat_messages: updatedMessages
    });

    if (type === 'prescription') {
      await db.integrations.Core.SendEmail({
        to: user.email,
        subject: 'Prescription from Consultation',
        body: `Prescription:\n\n${content}\n\nPlease consult your pharmacist.`
      });
      toast.success('Prescription sent to patient');
    }

    if (type === 'referral') {
      await db.integrations.Core.SendEmail({
        to: user.email,
        subject: 'Referral from Consultation',
        body: `Referral:\n\n${content}\n\nPlease schedule with the specialist.`
      });
      toast.success('Referral sent to patient');
    }

    setInput('');
  };

  const handleSendPrescription = () => {
    const prescription = prompt('Enter prescription details:');
    if (prescription) {
      sendMessage('prescription', prescription);
    }
  };

  const handleSendReferral = () => {
    const referral = prompt('Enter referral details (specialist, reason):');
    if (referral) {
      sendMessage('referral', referral);
    }
  };

  return (
    <div className="flex flex-col h-full bg-gray-50">
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.map((msg, idx) => (
          <div key={idx} className={`flex ${msg.sender === 'patient' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] rounded-lg p-3 ${
              msg.type === 'prescription' ? 'bg-green-100 border border-green-300' :
              msg.type === 'referral' ? 'bg-blue-100 border border-blue-300' :
              msg.sender === 'patient' ? 'bg-indigo-600 text-white' : 'bg-white border border-gray-200'
            }`}>
              <div className="flex items-center gap-2 mb-1">
                {msg.type === 'prescription' && <Pill className="w-4 h-4 text-green-600" />}
                {msg.type === 'referral' && <FileText className="w-4 h-4 text-blue-600" />}
                <span className={`text-xs font-semibold ${
                  msg.sender === 'patient' && msg.type === 'text' ? 'text-white/80' : 'text-gray-600'
                }`}>
                  {msg.sender_name}
                </span>
              </div>
              <p className={`text-sm ${
                msg.type === 'prescription' ? 'text-green-900 font-medium' :
                msg.type === 'referral' ? 'text-blue-900 font-medium' :
                msg.sender === 'patient' ? 'text-white' : 'text-gray-800'
              }`}>
                {msg.content}
              </p>
              {msg.type === 'prescription' && (
                <div className="text-xs text-green-700 mt-1">📋 Prescription</div>
              )}
              {msg.type === 'referral' && (
                <div className="text-xs text-blue-700 mt-1">🏥 Referral</div>
              )}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div className="border-t bg-white p-3 space-y-2">
        {isDoctor && (
          <div className="flex gap-2">
            <Button onClick={handleSendPrescription} size="sm" className="bg-green-600 hover:bg-green-700">
              <Pill className="w-4 h-4 mr-1" />
              Send Prescription
            </Button>
            <Button onClick={handleSendReferral} size="sm" className="bg-blue-600 hover:bg-blue-700">
              <FileText className="w-4 h-4 mr-1" />
              Send Referral
            </Button>
          </div>
        )}
        <div className="flex gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
            placeholder="Type a message..."
            className="flex-1"
          />
          <Button onClick={() => sendMessage()} className="bg-indigo-600 hover:bg-indigo-700">
            <Send className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}