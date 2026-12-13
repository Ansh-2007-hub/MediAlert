const db = globalThis.__B44_DB__ || { auth:{ isAuthenticated: async()=>false, me: async()=>null }, entities:new Proxy({}, { get:()=>({ filter:async()=>[], get:async()=>null, create:async()=>({}), update:async()=>({}), delete:async()=>({}) }) }), integrations:{ Core:{ UploadFile:async()=>({ file_url:'' }) } } };

import React, { useState, useRef } from 'react';

import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Video, VideoOff, Mic, MicOff, PhoneOff, Upload, FileText, MessageCircle } from 'lucide-react';
import { toast } from 'sonner';
import VideoChat from './VideoChat';

export default function VideoCallInterface({ appointment, onEndCall, onUploadDocument, isDoctor = false }) {
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [isMicOn, setIsMicOn] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const fileInputRef = useRef(null);

  const handleUploadDocument = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      const { file_url } = await db.integrations.Core.UploadFile({ file });
      await onUploadDocument(file_url);
      toast.success('Document uploaded');
    } catch (error) {
      toast.error('Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="grid md:grid-cols-3 gap-4">
      <Card className={`p-0 overflow-hidden bg-black ${showChat ? 'md:col-span-2' : 'md:col-span-3'}`}>
        {/* Video Container */}
        <div className="relative aspect-video bg-gradient-to-br from-gray-900 to-gray-800">
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-center text-white">
            <Video className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <p className="text-lg font-semibold">Video Call In Progress</p>
            <p className="text-sm text-gray-400">Dr. {appointment.doctor_name}</p>
          </div>
        </div>

        {/* Local Video Preview */}
        <div className="absolute bottom-4 right-4 w-32 h-24 bg-gray-700 rounded-lg overflow-hidden border-2 border-white/20">
          <div className="w-full h-full flex items-center justify-center text-white text-xs">
            Your Video
          </div>
        </div>

        {/* Call Duration */}
        <div className="absolute top-4 left-4 bg-black/50 backdrop-blur-sm px-3 py-2 rounded-lg text-white text-sm">
          00:00:00
        </div>
      </div>

        {/* Controls */}
        <div className="bg-gray-900 p-4 flex items-center justify-center gap-4">
          <Button
            onClick={() => setIsVideoOn(!isVideoOn)}
            className={`rounded-full w-12 h-12 p-0 ${isVideoOn ? 'bg-gray-700 hover:bg-gray-600' : 'bg-red-600 hover:bg-red-700'}`}
          >
            {isVideoOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
          </Button>

          <Button
            onClick={() => setIsMicOn(!isMicOn)}
            className={`rounded-full w-12 h-12 p-0 ${isMicOn ? 'bg-gray-700 hover:bg-gray-600' : 'bg-red-600 hover:bg-red-700'}`}
          >
            {isMicOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
          </Button>

          <Button
            onClick={() => setShowChat(!showChat)}
            className={`rounded-full w-12 h-12 p-0 ${showChat ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-gray-700 hover:bg-gray-600'}`}
          >
            <MessageCircle className="w-5 h-5" />
          </Button>

          <Button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="rounded-full w-12 h-12 p-0 bg-blue-600 hover:bg-blue-700"
          >
            <Upload className="w-5 h-5" />
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            onChange={handleUploadDocument}
            className="hidden"
            accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
          />

          <Button
            onClick={onEndCall}
            className="rounded-full w-12 h-12 p-0 bg-red-600 hover:bg-red-700"
          >
            <PhoneOff className="w-5 h-5" />
          </Button>
        </div>

        {/* Instructions */}
        <div className="bg-gray-800 px-4 py-3 text-center text-sm text-gray-300">
          <FileText className="w-4 h-4 inline mr-2" />
          Upload documents during the call to share with your doctor
        </div>
      </Card>

      {showChat && (
        <Card className="p-0 overflow-hidden h-[600px]">
          <div className="bg-indigo-600 text-white p-4 font-semibold">
            <MessageCircle className="w-5 h-5 inline mr-2" />
            Consultation Chat
          </div>
          <VideoChat appointment={appointment} isDoctor={isDoctor} />
        </Card>
      )}
    </div>
  );
}