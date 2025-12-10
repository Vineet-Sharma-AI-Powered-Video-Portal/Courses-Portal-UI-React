'use client';

import { useState, useRef, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';

interface Message {
  id: string;
  content: string;
  role: 'user' | 'assistant';
  timestamp: Date;
  suggestedTimestamp?: string;
  videoContentId: string;
  videoTitle?: string;
}

interface CourseChatProps {
  courseId: string;
  contentId: string;
  transcript: string;
  videoTitle?: string;
}

export default function CourseChat({ courseId, contentId, transcript, videoTitle }: CourseChatProps) {
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [currentVideoId, setCurrentVideoId] = useState(contentId);
  const [currentTranscript, setCurrentTranscript] = useState(transcript);
  
  const { user, token } = useAuth();

  // Load ALL messages from localStorage for this course
  const [messages, setMessages] = useState<Message[]>(() => {
    if (typeof window === 'undefined') return [];
    const saved = localStorage.getItem(`course-chat-${courseId}`);
    return saved ? JSON.parse(saved).map((msg: any) => ({
      ...msg,
      timestamp: new Date(msg.timestamp) // Convert string back to Date
    })) : [];
  });

  // Update current video context when props change
  useEffect(() => {
    if (contentId && contentId !== currentVideoId) {
      setCurrentVideoId(contentId);
    }
    if (transcript !== currentTranscript) {
      setCurrentTranscript(transcript);
    }
  }, [contentId, transcript, currentVideoId, currentTranscript]);

  // Save ALL messages to localStorage whenever they change
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem(`course-chat-${courseId}`, JSON.stringify(messages));
    }
  }, [messages, courseId]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isLoading || !currentTranscript) return;

    const userMessage: Message = {
      id: `user-${Date.now()}`,
      content: inputMessage,
      role: 'user',
      timestamp: new Date(),
      videoContentId: currentVideoId,
      videoTitle: videoTitle || `Video ${currentVideoId.slice(-4)}`
    };

    setMessages(prev => [...prev, userMessage]);
    setInputMessage('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/deepseek-chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token && { 'Authorization': `Bearer ${token}` })
        },
        body: JSON.stringify({
          message: inputMessage,
          transcript: currentTranscript,
          courseId,
          contentId: currentVideoId,
          userId: user?._id
        })
      });

      if (!response.ok) throw new Error('Failed to get response');

      const data = await response.json();
      
      const assistantMessage: Message = {
        id: `assistant-${Date.now()}`,
        content: data.answer,
        role: 'assistant',
        timestamp: new Date(),
        suggestedTimestamp: data.suggestedTimestamp,
        videoContentId: currentVideoId,
        videoTitle: videoTitle || `Video ${currentVideoId.slice(-4)}`
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Chat error:', error);
      setMessages(prev => [...prev, {
        id: `error-${Date.now()}`,
        content: 'Sorry, I encountered an error. Please try again.',
        role: 'assistant',
        timestamp: new Date(),
        videoContentId: currentVideoId,
        videoTitle: videoTitle || `Video ${currentVideoId.slice(-4)}`
      }]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleTimestampClick = (timestamp: string) => {
    const event = new CustomEvent('seek-to-timestamp', {
      detail: { timestamp }
    });
    window.dispatchEvent(event);
  };

  const clearChat = () => {
    setMessages([]);
    localStorage.removeItem(`course-chat-${courseId}`);
  };

  // Group messages by video for better organization
  const messagesByVideo = messages.reduce((acc, message) => {
    const videoId = message.videoContentId;
    if (!acc[videoId]) {
      acc[videoId] = [];
    }
    acc[videoId].push(message);
    return acc;
  }, {} as Record<string, Message[]>);

  // Get current video messages or all messages
  const currentVideoMessages = messagesByVideo[currentVideoId] || [];
  const hasOtherVideos = Object.keys(messagesByVideo).length > 1;

  return (
    <div>
      {/* Chat Header */}
      <div className="flex align-items-center justify-content-between mb-3">
        <div className="text-sm text-color-secondary">
          <i className="pi pi-comments mr-2"></i>
          Video Assistant
          {videoTitle && (
            <span className="ml-2 text-xs bg-primary-100 text-primary-700 px-2 py-1 rounded">
              {videoTitle}
            </span>
          )}
        </div>
        {messages.length > 0 && (
          <button
            onClick={clearChat}
            className="p-button p-component p-button-text p-button-sm"
            title="Clear all chat history"
          >
            <i className="pi pi-trash text-xs"></i>
          </button>
        )}
      </div>

      {/* Messages Container */}
      <div className="border-1 surface-border border-round p-3 mb-3" style={{ height: '300px', overflowY: 'auto' }}>
        {messages.length === 0 ? (
          <div className="text-center py-4">
            <i className="pi pi-comments text-2xl text-color-secondary mb-2"></i>
            <p className="text-sm text-color-secondary m-0">Ask questions about the video</p>
            {!currentTranscript && (
              <p className="text-xs text-color-secondary mt-1">Play a video to start chatting</p>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {/* Show messages from other videos if they exist */}
            {hasOtherVideos && Object.entries(messagesByVideo).map(([videoId, videoMessages]) => {
              if (videoId === currentVideoId) return null;
              
              const firstMessage = videoMessages[0];
              return (
                <div key={videoId} className="border-left-2 border-primary-500 pl-2">
                  <div className="text-xs text-color-secondary mb-1">
                    <i className="pi pi-video mr-1"></i>
                    Previous video: {firstMessage.videoTitle || `Video ${videoId.slice(-4)}`}
                  </div>
                  {videoMessages.slice(-2).map((message) => (
                    <div
                      key={message.id}
                      className={`text-xs p-1.5 border-round mb-1 ${message.role === 'user' ? 'bg-primary-50' : 'bg-surface-50'}`}
                    >
                      <div className="flex align-items-center gap-1 mb-0.5">
                        <i className={`pi ${message.role === 'user' ? 'pi-user text-primary text-2xs' : 'pi-robot text-color-secondary text-2xs'}`}></i>
                        <span className="text-2xs text-color-secondary">
                          {message.role === 'user' ? 'You' : 'Assistant'}
                        </span>
                      </div>
                      <div className="whitespace-pre-wrap line-clamp-2">
                        {message.content.substring(0, 100)}
                        {message.content.length > 100 ? '...' : ''}
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}

            {/* Current video messages */}
            {currentVideoMessages.length > 0 && (
              <div className="space-y-2">
                {currentVideoMessages.map((message) => (
                  <div
                    key={message.id}
                    className={`text-sm p-2 border-round ${message.role === 'user' ? 'bg-primary-100 ml-4 border-primary-300' : 'bg-surface-100 mr-4 border-surface-300'}`}
                  >
                    <div className="flex align-items-center gap-1 mb-1">
                      <i className={`pi ${message.role === 'user' ? 'pi-user text-primary' : 'pi-robot text-color-secondary'}`}></i>
                      <span className="text-xs text-color-secondary">
                        {message.role === 'user' ? 'You' : 'Assistant'}
                        <span className="ml-1 text-2xs">
                          {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </span>
                    </div>
                    <div className="whitespace-pre-wrap">
                      {message.content}
                    </div>
                    {message.suggestedTimestamp && (
                      <div className="mt-1">
                        <button
                          onClick={() => handleTimestampClick(message.suggestedTimestamp!)}
                          className="p-button p-component p-button-text p-button-sm p-button-success"
                        >
                          <i className="pi pi-play mr-1"></i>
                          Jump to {message.suggestedTimestamp}
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}

            {isLoading && (
              <div className="p-2">
                <div className="flex align-items-center gap-2">
                  <i className="pi pi-robot text-color-secondary"></i>
                  <div className="flex gap-1">
                    <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce"></div>
                    <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                    <div className="w-1.5 h-1.5 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input Area */}
      <div>
        <div className="p-inputgroup">
          <textarea
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={currentTranscript ? "Ask about this video..." : "Play a video to start chatting..."}
            className="p-inputtext p-component w-full"
            rows={2}
            disabled={isLoading || !currentTranscript}
            style={{ fontSize: '0.875rem' }}
          />
          <button
            onClick={handleSendMessage}
            disabled={!inputMessage.trim() || isLoading || !currentTranscript}
            className="p-button p-component"
          >
            <i className="pi pi-send"></i>
          </button>
        </div>
        <div className="flex align-items-center justify-content-between text-xs text-color-secondary mt-1">
          <span>
            {messages.length > 0 && `${messages.length} messages saved`}
          </span>
          <span>
            {currentTranscript ? 'Press Enter to send' : 'Play a video first'}
          </span>
        </div>
      </div>
    </div>
  );
}