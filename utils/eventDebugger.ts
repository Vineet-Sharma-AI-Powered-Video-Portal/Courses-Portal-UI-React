// utils/eventDebugger.ts
import { bookmarkEventBus } from './BookmarkEventBus';

export const enableEventDebugging = () => {
  if (process.env.NODE_ENV === 'development') {
    console.log('🔍 Enabling BookmarkEventBus debugging');
    
    // Subscribe to all events
    const unsubscribe = bookmarkEventBus.subscribe('*', (event, data) => {
      console.group(`📢 Event: ${event}`);
      console.log('Data:', data);
      console.log('Timestamp:', new Date().toISOString());
      console.log('Call stack:', new Error().stack?.split('\n').slice(2, 6).join('\n'));
      console.groupEnd();
    });
    
    // Log event bus stats periodically
    const interval = setInterval(() => {
      const events = bookmarkEventBus.getAllEvents();
      console.log('📊 EventBus Stats:', {
        totalEvents: events.length,
        events: events.map(event => ({
          name: event,
          listeners: bookmarkEventBus.getListenerCount(event)
        }))
      });
    }, 30000); // Every 30 seconds
    
    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }
  
  return () => {}; // No-op in production
};

// Usage in your main layout or app component
// enableEventDebugging();