'use client';

import { useState, useRef, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { showToast } from '@/component/ToastProvider';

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

// Helper function to render markdown-like text
const renderMarkdownText = (text: string) => {
  if (!text) return null;

  // Split by lines and process each line
  return text.split('\n').map((line, index) => {
    // Handle bullet points (starting with - or * or •)
    if (line.trim().match(/^[-*•]\s+/)) {
      return (
        <div key={index} className="flex align-items-start gap-2 mb-1">
          <span className="text-primary-600 mt-1">•</span>
          <span className="flex-1">{line.replace(/^[-*•]\s+/, '')}</span>
        </div>
      );
    }

    // Handle bold text with ** or __
    if (line.includes('**') || line.includes('__')) {
      let processedLine = line;
      const parts = [];
      
      // Process bold text
      while (processedLine.includes('**')) {
        const before = processedLine.substring(0, processedLine.indexOf('**'));
        processedLine = processedLine.substring(processedLine.indexOf('**') + 2);
        const boldText = processedLine.substring(0, processedLine.indexOf('**'));
        processedLine = processedLine.substring(processedLine.indexOf('**') + 2);
        
        if (before) parts.push(<span key={parts.length}>{before}</span>);
        parts.push(<strong key={parts.length} className="font-semibold text-900">{boldText}</strong>);
      }
      
      if (processedLine) parts.push(<span key={parts.length}>{processedLine}</span>);
      return <div key={index} className="mb-1">{parts}</div>;
    }

    // Handle headings (## or ###)
    if (line.trim().startsWith('## ')) {
      return (
        <div key={index} className="font-semibold text-lg text-900 mb-2 mt-3">
          {line.replace('## ', '')}
        </div>
      );
    }
    if (line.trim().startsWith('### ')) {
      return (
        <div key={index} className="font-semibold text-base text-900 mb-1 mt-2">
          {line.replace('### ', '')}
        </div>
      );
    }

    // Handle code blocks with backticks
    if (line.includes('`')) {
      const parts = line.split('`');
      return (
        <div key={index} className="mb-1">
          {parts.map((part, i) => 
            i % 2 === 0 ? (
              <span key={i}>{part}</span>
            ) : (
              <code key={i} className="bg-surface-200 text-700 px-1 py-0.5 rounded text-xs font-mono">
                {part}
              </code>
            )
          )}
        </div>
      );
    }

    // Handle numbered lists
    if (line.trim().match(/^\d+\.\s/)) {
      return (
        <div key={index} className="flex align-items-center gap-2 mb-1">
          <span className="text-primary-600 font-medium min-w-4">{line.match(/^\d+/)?.[0]}.</span>
          <span className="flex-1">{line.replace(/^\d+\.\s+/, '')}</span>
        </div>
      );
    }

    // Handle empty lines
    if (line.trim() === '') {
      return <div key={index} className="h-2"></div>;
    }

    // Regular text
    return <div key={index} className="mb-1">{line}</div>;
  });
};

export default function CourseChat({ courseId, contentId, transcript, videoTitle }: CourseChatProps) {
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [currentVideoId, setCurrentVideoId] = useState(contentId);
  const [currentTranscript, setCurrentTranscript] = useState(transcript);
  const [messageHistory, setMessageHistory] = useState<Message[]>([]);
  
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

  // Keep track of recent messages for bookmark context
  useEffect(() => {
    // Store last 10 messages for context
    setMessageHistory(messages.slice(-10));
  }, [messages]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Function to get existing bookmark for this section using sectionId endpoint
  const getExistingBookmark = async (sectionId: string): Promise<any | null> => {
    try {
      // Use the section-specific endpoint to get bookmarks for this section
      const response = await fetch(
        `http://localhost:8000/api/v1/sections/${sectionId}/bookmarks`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
        }
      );

      if (response.ok) {
        const existingBookmarks = await response.json();
        console.log('Existing bookmarks for section:', existingBookmarks.length);
        
        // Filter for current user's bookmarks only
        const userBookmarks = existingBookmarks.filter((bookmark: any) => 
          bookmark.userId === user._id
        );
        
        console.log('User bookmarks for section:', userBookmarks.length);
        
        if (userBookmarks.length > 0) {
          console.log('Found existing user bookmark:', userBookmarks[0]);
          return userBookmarks[0];
        }
      }
      return null;
    } catch (error) {
      console.error('Error checking existing bookmarks:', error);
      return null;
    }
  };

  // Function to update existing bookmark with new tag - INCLUDES USERID
  const updateExistingBookmark = async (bookmarkId: string, cleanTimestamp: string, messageContent: string, userQuestion: string) => {
    try {
      // Get the current bookmark first to preserve existing tags
      const getResponse = await fetch(`http://localhost:8000/api/v1/bookmarks/${bookmarkId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!getResponse.ok) {
        throw new Error('Failed to get existing bookmark');
      }

      const existingBookmark = await getResponse.json();
      
      // Get existing tags or start with empty array
      const existingTags = existingBookmark.tags || [];
      
      // Create tag text that includes both question and response
      const tagText = formatTagText(userQuestion, messageContent);

      // Add new tag to existing tags (don't check for duplicates for now)
      const newTag = {
        position: cleanTimestamp,
        text: tagText
      };

      // IMPORTANT: Include userId in the PUT payload
      const updateData = {
        userId: user._id, // Add userId to payload
        courseId: existingBookmark.courseId,
        sectionId: existingBookmark.sectionId,
        contentId: existingBookmark.contentId,
        //title: existingBookmark.title || `Bookmark at ${cleanTimestamp}`,
        //title: existingBookmark.title ,
        position: existingBookmark.position || 0,
        tags: [...existingTags, newTag],
        // Preserve existing notes or keep empty
        notes: existingBookmark.notes || '',
        isActive: true,
        updatedAt: new Date().toISOString()
      };

      console.log('Updating bookmark with data:', updateData);

      const updateResponse = await fetch(`http://localhost:8000/api/v1/bookmarks/${bookmarkId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updateData)
      });

      if (!updateResponse.ok) {
        const errorData = await updateResponse.json();
        console.error('Update failed:', updateResponse.status, errorData);
        throw new Error(errorData.detail || 'Failed to update bookmark');
      }

      const updatedBookmark = await updateResponse.json();
      console.log('Bookmark updated successfully');
      return updatedBookmark;
    } catch (error) {
      console.error('Error updating existing bookmark:', error);
      throw error;
    }
  };

  // Helper function to format tag text with question and response
  const formatTagText = (question: string, response: string): string => {
    // Truncate question and response if too long
    const maxLength = 150;
    const truncatedQuestion = question.length > maxLength 
      ? question.substring(0, maxLength) + '...' 
      : question;
    
    const truncatedResponse = response.length > maxLength 
      ? response.substring(0, maxLength) + '...' 
      : response;
    
    return `Q: ${truncatedQuestion} → A: ${truncatedResponse}`;
  };

  // Function to find the user question that prompted this response
  const findUserQuestionForResponse = (responseMessageId: string): string => {
    // Find the index of the response message
    const responseIndex = messageHistory.findIndex(msg => msg.id === responseMessageId);
    
    if (responseIndex === -1 || responseIndex === 0) {
      return "User question not found";
    }
    
    // Look backwards for the most recent user message
    for (let i = responseIndex - 1; i >= 0; i--) {
      if (messageHistory[i].role === 'user') {
        return messageHistory[i].content;
      }
    }
    
    return "User question not found";
  };

  // Handle bookmark creation - USING SECTION ID ENDPOINT
  const handleCreateBookmark = async (timestamp: string, responseMessage: string, responseMessageId?: string) => {
    if (!user || !currentVideoId || !courseId || !token) {
      console.error('Cannot create bookmark: missing required info');
      showToast('error', 'Bookmark Failed', 'Please login to create bookmarks');
      return;
    }

    try {
      // Extract clean timestamp
      const cleanTimestamp = timestamp.replace(/[\[\]]/g, '');
      
      // Find the user question that prompted this response
      const userQuestion = responseMessageId 
        ? findUserQuestionForResponse(responseMessageId)
        : "Question not available";
      
      console.log('Creating bookmark with:', {
        timestamp: cleanTimestamp,
        userQuestion: userQuestion.substring(0, 50) + '...',
        response: responseMessage.substring(0, 50) + '...'
      });
      
      console.log('Checking for existing bookmark for section:', currentVideoId);
      
      // Step 1: Check for existing bookmark using section endpoint
      const existingBookmark = await getExistingBookmark(currentVideoId);
      
      if (existingBookmark) {
        console.log('Bookmark exists, updating...');
        // Step 2: Update existing bookmark with PUT (includes userId)
        const updatedBookmark = await updateExistingBookmark(
          existingBookmark._id, 
          cleanTimestamp, 
          responseMessage,
          userQuestion
        );
        
        if (updatedBookmark) {
          showToast('success', 'Bookmark Updated', `Added timestamp ${cleanTimestamp} to existing bookmark`);
          
          // Emit event to refresh bookmarks
          const bookmarkEvent = new CustomEvent('bookmark-updated', {
            detail: { 
              courseId, 
              bookmarkId: existingBookmark._id,
              contentId: currentVideoId
            }
          });
          window.dispatchEvent(bookmarkEvent);
        }
        return; // STOP - Don't create new bookmark
      }
      
      // Step 3: Create NEW bookmark with POST
      console.log('No existing bookmark, creating new...');
      
      // Create tag text that includes both question and response
      const tagText = formatTagText(userQuestion, responseMessage);
      
      const bookmarkData = {
        userId: user._id,
        courseId: courseId,
        sectionId: currentVideoId,
        contentId: currentVideoId,
        //title: `Chat Bookmark at ${cleanTimestamp}`,
        position: 0,
        tags: [{
          position: cleanTimestamp,
          text: tagText
        }],
        notes: '', // Keep notes empty for new bookmarks
        isActive: true
      };

      console.log('Creating new bookmark:', bookmarkData);

      const response = await fetch(`http://localhost:8000/api/v1/bookmarks`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(bookmarkData)
      });

      if (!response.ok) {
        const errorData = await response.json();
        console.error('Create failed:', response.status, errorData);
        
        // If we get 409, try to update instead
        if (response.status === 409) {
          showToast('info', 'Bookmark Exists', 'Updating existing bookmark...');
          
          // Try to find and update the existing bookmark
          const newExistingBookmark = await getExistingBookmark(currentVideoId);
          if (newExistingBookmark) {
            const updatedBookmark = await updateExistingBookmark(
              newExistingBookmark._id, 
              cleanTimestamp, 
              responseMessage,
              userQuestion
            );
            if (updatedBookmark) {
              showToast('success', 'Bookmark Updated', 'Added tag to existing bookmark');
            }
          }
          return;
        }
        
        throw new Error(errorData.detail || 'Failed to create bookmark');
      }

      const newBookmark = await response.json();
      
      showToast('success', 'Bookmark Created', `New bookmark created at ${cleanTimestamp}`);
      
      // Emit event to refresh bookmarks
      const bookmarkEvent = new CustomEvent('bookmark-added', {
        detail: { 
          courseId, 
          bookmarkId: newBookmark._id,
          contentId: currentVideoId
        }
      });
      window.dispatchEvent(bookmarkEvent);
      
    } catch (error) {
      console.error('Error with bookmark:', error);
      showToast('error', 'Bookmark Failed', error instanceof Error ? error.message : 'Failed to create bookmark');
    }
  };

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
                        {renderMarkdownText(message.content.substring(0, 100))}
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
                      {renderMarkdownText(message.content)}
                    </div>
                    {message.suggestedTimestamp && (
                      <div className="flex gap-1 mt-1">
                        <button
                          onClick={() => handleTimestampClick(message.suggestedTimestamp!)}
                          className="p-button p-component p-button-text p-button-sm p-button-success flex-1"
                        >
                          <i className="pi pi-play mr-1"></i>
                          Jump to {message.suggestedTimestamp}
                        </button>
                        <button
                          onClick={() => handleCreateBookmark(message.suggestedTimestamp!, message.content, message.id)}
                          className="p-button p-component p-button-text p-button-sm p-button-warning"
                          title="Create bookmark at this timestamp"
                        >
                          <i className="pi pi-bookmark"></i>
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