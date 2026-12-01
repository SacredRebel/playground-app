
import React, { createContext, useContext, useState, useEffect, useRef } from 'react';

interface Message {
  id: string;
  text: string;
  isUser: boolean;
  timestamp: Date;
}

interface ChatContextType {
  messages: Message[];
  isExpanded: boolean;
  isProcessing: boolean;
  addMessage: (text: string, isUser: boolean) => void;
  setIsExpanded: (expanded: boolean) => void;
  setIsProcessing: (processing: boolean) => void;
  clearMessages: () => void;
}

const ChatContext = createContext<ChatContextType | undefined>(undefined);

export const ChatProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  // Load messages from localStorage on mount
  useEffect(() => {
    const savedMessages = localStorage.getItem('chat-messages');
    const savedExpanded = localStorage.getItem('chat-expanded');
    
    if (savedMessages) {
      try {
        const parsed = JSON.parse(savedMessages) as (Omit<Message, 'timestamp'> & {timestamp: string})[];
        // Convert timestamp strings back to Date objects
        const messagesWithDates = parsed.map((msg) => ({
          ...msg,
          timestamp: new Date(msg.timestamp)
        }));
        setMessages(messagesWithDates);
      } catch (error) {
        console.error('Error parsing saved messages:', error);
      }
    }

    if (savedExpanded) {
      setIsExpanded(savedExpanded === 'true');
    }
  }, []);

  // Save messages to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('chat-messages', JSON.stringify(messages));
  }, [messages]);

  // Save expanded state to localStorage
  useEffect(() => {
    localStorage.setItem('chat-expanded', isExpanded.toString());
  }, [isExpanded]);

  const addMessage = (text: string, isUser: boolean) => {
    const newMessage: Message = {
      id: Date.now().toString() + Math.random(),
      text,
      isUser,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, newMessage]);
  };

  const clearMessages = () => {
    setMessages([]);
    localStorage.removeItem('chat-messages');
  };

  return (
    <ChatContext.Provider value={{
      messages,
      isExpanded,
      isProcessing,
      addMessage,
      setIsExpanded,
      setIsProcessing,
      clearMessages
    }}>
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => {
  const context = useContext(ChatContext);
  if (context === undefined) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return context;
};
