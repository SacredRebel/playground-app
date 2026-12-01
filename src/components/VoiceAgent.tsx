
import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Mic, MicOff, Send, MessageCircle, X, Settings } from 'lucide-react';
import { useVoiceRecording } from '../hooks/useVoiceRecording';
import { openrouterService } from '../services/openrouterService';
import { useSettings } from '../contexts/SettingsContext';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Card, CardContent } from './ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { availableModels } from '../services/openrouterService';

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
}

interface VoiceAgentProps {
  persistent?: boolean;
}

export const VoiceAgent: React.FC<VoiceAgentProps> = ({ persistent = false }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  
  const { isRecording, isTranscribing, startRecording, stopRecording } = useVoiceRecording();
  const { settings, updateSetting } = useSettings();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const addMessage = (text: string, isUser: boolean) => {
    const newMessage: Message = {
      id: Date.now().toString(),
      text,
      isUser,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, newMessage]);
  };

  const handleVoiceToggle = async () => {
    if (isRecording) {
      try {
        const transcription = await stopRecording();
        if (transcription.trim()) {
          setInputText(transcription);
        }
      } catch (error) {
        console.error('Voice recording error:', error);
        addMessage('Sorry, I had trouble processing your voice. Please try again.', false);
      }
    } else {
      try {
        await startRecording();
      } catch (error) {
        console.error('Voice recording start error:', error);
        addMessage('Unable to access microphone. Please check permissions.', false);
      }
    }
  };

  const handleSendMessage = async () => {
    if (!inputText.trim() || isProcessing) return;

    const userMessage = inputText.trim();
    setInputText('');
    addMessage(userMessage, true);
    setIsProcessing(true);

    try {
      const response = await openrouterService.sendMessage([
        { role: 'user', content: userMessage }
      ], settings.aiModel);
      addMessage(response, false);
    } catch (error) {
      console.error('AI response error:', error);
      addMessage('Sorry, I encountered an error. Please try again.', false);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  if (!persistent && !isExpanded) {
    return (
      <motion.button
        className="voice-agent-button w-16 h-16 rounded-full text-white font-bold shadow-lg transition-all duration-300 hover:shadow-xl"
        onClick={() => setIsExpanded(true)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 20 }}
      >
        <MessageCircle size={24} />
      </motion.button>
    );
  }

  return (
    <AnimatePresence>
      {(persistent || isExpanded) && (
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.9 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 20, scale: 0.9 }}
          transition={{ type: "spring", stiffness: 300, damping: 30 }}
          className="w-80 max-w-[90vw]"
        >
          <Card className="shadow-xl border-0 overflow-hidden">
            {/* Header */}
            <div className="voice-agent-button px-4 py-3 text-white">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
                  <span className="font-medium">AI Assistant</span>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowSettings(!showSettings)}
                    className="text-white hover:bg-white/20 p-1 h-auto"
                  >
                    <Settings size={16} />
                  </Button>
                  {!persistent && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setIsExpanded(false)}
                      className="text-white hover:bg-white/20 p-1 h-auto"
                    >
                      <X size={16} />
                    </Button>
                  )}
                </div>
              </div>
            </div>

            {/* Settings Panel */}
            <AnimatePresence>
              {showSettings && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="border-b bg-muted/50 p-3"
                >
                  <div className="space-y-2">
                    <label className="text-xs font-medium text-muted-foreground">AI Model</label>
                    <Select 
                      value={settings.aiModel} 
                      onValueChange={(value) => updateSetting('aiModel', value)}
                    >
                      <SelectTrigger className="h-8 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {availableModels.map((model) => (
                          <SelectItem key={model.id} value={model.id} className="text-xs">
                            {model.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Messages */}
            <CardContent className="h-64 overflow-y-auto p-0">
              <div className="p-4 space-y-3">
                {messages.length === 0 && (
                  <div className="text-center text-muted-foreground text-sm py-8">
                    <MessageCircle className="mx-auto mb-2 opacity-50" size={32} />
                    <p>Start a conversation...</p>
                  </div>
                )}
                
                {messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${message.isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[80%] p-2 rounded-lg text-sm ${
                        message.isUser
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {message.text}
                    </div>
                  </div>
                ))}
                
                {isProcessing && (
                  <div className="flex justify-start">
                    <div className="bg-muted text-muted-foreground p-2 rounded-lg text-sm">
                      <div className="flex items-center gap-1">
                        <div className="w-2 h-2 bg-current rounded-full animate-bounce" />
                        <div className="w-2 h-2 bg-current rounded-full animate-bounce delay-100" />
                        <div className="w-2 h-2 bg-current rounded-full animate-bounce delay-200" />
                      </div>
                    </div>
                  </div>
                )}
                
                <div ref={messagesEndRef} />
              </div>
            </CardContent>

            {/* Input */}
            <div className="border-t p-3">
              <div className="flex items-center gap-2">
                <div className="flex-1 relative">
                  <Input
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder={isTranscribing ? "Transcribing..." : "Type your message..."}
                    disabled={isTranscribing || isProcessing}
                    className="pr-10 text-foreground bg-background border-input placeholder:text-muted-foreground"
                  />
                </div>
                
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={handleVoiceToggle}
                  disabled={isTranscribing}
                  className={`p-2 ${isRecording ? 'text-red-500 animate-pulse' : 'text-muted-foreground'}`}
                >
                  {isRecording ? <MicOff size={16} /> : <Mic size={16} />}
                </Button>
                
                <Button
                  onClick={handleSendMessage}
                  disabled={!inputText.trim() || isProcessing || isTranscribing}
                  size="sm"
                  className="p-2"
                >
                  <Send size={16} />
                </Button>
              </div>
            </div>
          </Card>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
