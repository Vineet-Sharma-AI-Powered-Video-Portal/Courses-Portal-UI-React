# Courses Portal - React/Next.js Application

A comprehensive course management and learning platform built with Next.js, React, and PrimeReact components.

## 📋 Table of Contents
- [Overview](#-overview)
- [Features](#-features)
- [Project Structure](#-project-structure)
- [Installation](#-installation)
- [Development](#-development)
- [Deployment](#-deployment)
- [Available Themes](#-available-themes)
- [UML Diagrams](#-uml-diagrams)
- [API Documentation](#-api-documentation)
- [Change Log](#-change-log)

## 🎯 Overview
The Courses Portal is a full-stack web application designed for managing and delivering online courses. It provides a modern, responsive interface for both learners and administrators with features like course browsing, video playback, progress tracking, bookmarking, and comprehensive admin tools.

## ✨ Features

### For Learners
- **Course Catalog**: Browse and search through available courses
- **Course Player**: Integrated video player with transcript support
- **Progress Tracking**: Automatic save and resume functionality
- **Bookmark System**: Save and organize important moments in courses
- **AI Transcript Chat**: Interactive chat interface for asking questions about video content
- **Responsive Design**: Mobile-friendly interface
- **Continue Watching**: Pick up where you left off

### For Administrators
- **Course Management**: Create, edit, and delete courses
- **Course Content Management**: Advanced admin interface for managing course videos, transcripts, and materials
- **Content Management**: Upload and organize course materials
- **Asset Management**: Manage documents, PDFs, and supplementary materials
- **User Management**: Admin panel for user administration
- **Analytics**: Dashboard with course statistics

## Screens

|<a href="documents/Screenshot8.png" width="250"><img src="documents/Screenshot1.png" width="250"></a> | <a href="documents/Screenshot2.png" width="250"><img src="documents/Screenshot2.png" width="250"></a>|<a href="documents/Screenshot3.png" width="250"><img src="documents/Screenshot3.png" width="250"></a>|<a href="documents/Screenshot4.png" width="250"><img src="documents/Screenshot4.png" width="250"></a>|<a href="documents/Screenshot5.png" width="250"><img src="documents/Screenshot5.png" width="250"></a>|<a href="documents/Screenshot6.png" width="250"><img src="documents/Screenshot6.png" width="250"></a>|<a href="documents/Screenshot7.png" width="250"><img src="documents/Screenshot7.png" width="250"></a>|<a href="documents/Screenshot7.png" width="250"><img src="documents/Screenshot8.png" width="250"></a>|<a href="documents/Screenshot7.png" width="250"><img src="documents/Screenshot9.png" width="250"></a>|

## 🏗️ Project Structure
```
courses-portal/
├── app/                    # Next.js App Router pages
│   ├── (main)/           # Public routes
│   ├── admin/            # Admin panel routes
│   │   ├── courses/      # Course management
│   │   ├── content/      # Course content management (new)
│   │   └── users/        # User management
│   ├── auth/             # Authentication routes
│   ├── api/              # API routes
│   └── course/           # Course-related routes
├── components/           # Reusable React components
│   ├── admin/           # Admin-specific components
│   │   └── content/     # Course content admin components (new)
├── context/             # React context providers
├── layout/              # Application layouts
├── services/            # API service layers
├── types/               # TypeScript definitions
├── utils/               # Utility functions
│   ├── BookmarkEventBus.ts  # Event bus for bookmark communication
│   ├── TranscriptAnalyzer.ts # AI transcript analysis utilities
└── public/              # Static assets and themes
```

## 🚀 Installation

### Prerequisites
- Node.js 18+
- Docker (optional)
- MongoDB (for backend)

### Local Development
1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd courses-portal
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Setup** Create a `.env` file:
   ```
   NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1
   NEXTAUTH_SECRET=your-secret-key
   OPENAI_API_KEY=your-openai-api-key
   ```

4. **Start development server**
   ```bash
   npm run dev
   ```

### Docker Development
```bash
# Development with hot reload
docker-compose up --build

# Production build
docker-compose -f docker-compose.prod.yml up --build -d
```

## 🎨 Available Themes
The application supports multiple PrimeReact themes located in `public/themes/`:

### PrimeOne Design Themes
- **Lara Light**: Indigo, Blue, Purple, Teal, Amber, Cyan, Green, Pink
- **Lara Dark**: Indigo, Blue, Purple, Teal, Amber, Cyan, Green, Pink
- **Soho**: Light & Dark variants
- **Viva**: Light & Dark variants

### Bootstrap Themes
- **Bootstrap 4**: Light Blue, Light Purple, Dark Blue, Dark Purple

### Material Design Themes
- **MD**: Light/Dark Indigo, Light/Dark Deep Purple
- **MD Compact**: Light/Dark Indigo, Light/Dark Deep Purple

### Theme Configuration
Themes can be switched dynamically through the AppConfig component. Each theme includes:
- Complete color scheme
- Typography settings
- Component styling
- Dark/light mode variants

To change themes:
1. Click the settings cog in the top bar
2. Select your preferred theme from the theme picker
3. The change applies immediately

## 🔧 Development

### Key Technologies
- **Frontend**: Next.js 14, React 18, TypeScript
- **UI Components**: PrimeReact, PrimeFlex, PrimeIcons
- **Styling**: SCSS with CSS modules
- **State Management**: React Context
- **Video Player**: React Player
- **AI Integration**: OpenAI GPT-4 for transcript analysis
- **Authentication**: JWT tokens with Google OAuth
- **API Client**: Custom fetch wrapper with auth

### Development Scripts
```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint
npm run format       # Format code with Prettier
```

## 📊 UML Diagrams

### AI Transcript Chat Architecture
```mermaid
graph TB
    subgraph AI Chat System
        A[TranscriptChat Component] --> B[Chat Interface]
        A --> C[Message History]
        A --> D[Question Input]
        
        B --> E[OpenAI API Integration]
        E --> F[GPT-4 Model]
        F --> G[Transcript Context]
        G --> H[Semantic Search]
        
        H --> I[Relevant Transcript Segments]
        I --> J[Response Generation]
        J --> K[Formatted Answer]
        
        K --> L[Contextual Bookmarks]
        L --> M[Auto Bookmark Creation]
    end
    
    subgraph Integration Points
        N[Video Player] --> O[Current Transcript]
        O --> P[Chat Context]
        
        Q[Bookmark System] --> R[BookmarkEventBus]
        R --> S[Auto-bookmark Events]
        
        T[User Profile] --> U[Learning Preferences]
        U --> V[Personalized Responses]
    end
    
    style A fill:#e1f5fe
    style E fill:#f3e5f5
    style M fill:#e8f5e8
```

### Bookmark Event Bus Architecture
```mermaid
graph TB
    subgraph BookmarkEventBus
        A[Event Bus] --> B[bookmark-added]
        A --> C[bookmark-updated]
        A --> D[bookmark-deleted]
        A --> E[play-from-bookmark]
        A --> F[ai-bookmark-suggestion]
    end
    
    subgraph Components
        G[VideoList]
        H[CoursePlayer]
        I[CourseBookmarks]
        J[TranscriptChat]
    end
    
    subgraph Event Flow
        G -- "Emits: bookmark-added<br>bookmark-updated" --> A
        I -- "Emits: play-from-bookmark" --> A
        J -- "Emits: ai-bookmark-suggestion" --> A
        A -- "Subscribes to: play-from-bookmark" --> H
        A -- "Subscribes to: bookmark-added<br>bookmark-updated<br>bookmark-deleted<br>ai-bookmark-suggestion" --> I
        A -- "Subscribes to: bookmark-added" --> J
    end
    
    subgraph Data Flow
        K[User Action] --> G
        L[Bookmark Play] --> I
        M[AI Suggestion] --> J
        H -- "Seeks to timestamp" --> N[Video Player]
    end
    
    style A fill:#e1f5fe
    style G fill:#f3e5f5
    style H fill:#e8f5e8
    style I fill:#fff3e0
    style J fill:#fff0f0
```

### AI Transcript Chat Flow Sequence
```mermaid
sequenceDiagram
    participant U as User
    participant TC as TranscriptChat
    participant OA as OpenAI API
    participant TS as Transcript Service
    participant BEB as BookmarkEventBus
    participant BP as Bookmark Panel
    participant VP as Video Player

    U->>TC: Asks question about transcript
    TC->>TS: Gets current video transcript
    TS-->>TC: Returns transcript text
    TC->>OA: Sends transcript + question
    OA-->>TC: Returns AI response
    TC->>U: Displays answer
    
    alt Answer contains timestamp
        TC->>BEB: Emits "ai-bookmark-suggestion"
        BEB->>BP: Notifies new suggestion
        BP->>U: Shows suggested bookmark
        U->>BP: Clicks to accept
        BP->>BEB: Emits "bookmark-added"
        BEB->>VP: Updates transcript highlights
    end
    
    alt User wants to bookmark answer
        U->>TC: Clicks "Bookmark Answer"
        TC->>BEB: Emits "bookmark-added" with AI context
        BEB->>BP: Refreshes bookmark list
    end
```

### Bookmark Event Flow Sequence
```mermaid
sequenceDiagram
    participant U as User
    participant VL as VideoList
    participant BEB as BookmarkEventBus
    participant CB as CourseBookmarks
    participant CP as CoursePlayer
    participant API as Backend API
    
    U->>VL: Clicks bookmark icon
    VL->>API: Saves bookmark
    API-->>VL: Returns bookmark data
    VL->>BEB: Emits "bookmark-added" event
    BEB->>CB: Notifies "bookmark-added"
    CB->>API: Refreshes bookmark list
    API-->>CB: Returns updated bookmarks
    CB->>U: Updates UI
    
    U->>CB: Clicks play on bookmark tag
    CB->>BEB: Emits "play-from-bookmark" event
    BEB->>CP: Notifies "play-from-bookmark"
    CP->>CP: Seeks to timestamp
    CP->>U: Plays video from bookmark
```

### Event Flow In Components
```mermaid
sequenceDiagram
    participant VP as Video Player
    participant EB as Event Bus
    participant BS as Bookmark Sidebar
    participant TP as Transcript Panel
    participant TC as Transcript Chat
    participant VL as Video List
    participant AN as Analytics
    participant AI as AI Engine

    VP->>EB: publish("BOOKMARK_ADDED", data)
    EB-->>BS: onBookmarkAdded(data)
    EB-->>TP: highlightTimestamp(data)
    EB-->>TC: updateChatContext(data)
    EB-->>VL: updateBadge(data)
    EB-->>AN: logEvent(data)
    EB-->>AI: processLearningSignal(data)
    
    TC->>EB: publish("AI_QUESTION_ASKED", data)
    EB-->>AI: analyzeTranscript(data)
    AI-->>TC: returnAnswer(data)
    TC->>EB: publish("AI_BOOKMARK_SUGGESTION", data)
    EB-->>BS: suggestBookmark(data)
```

### System Architecture
```mermaid
graph TB
    subgraph Frontend
        A[Next.js App] --> B[React Components]
        B --> C[PrimeReact UI]
        B --> D[React Context]
        A --> E[API Routes]
    end
    
    subgraph Backend
        F[Node.js API] --> G[Authentication]
        F --> H[Course Service]
        F --> I[User Service]
        F --> J[Progress Service]
        F --> K[Content Admin Service]
        F --> L[AI Service]
    end
    
    subgraph Database
        M[MongoDB] --> N[Courses]
        M --> O[Users]
        M --> P[Progress]
        M --> Q[Bookmarks]
        M --> R[Course Content]
        M --> S[Chat History]
    end
    
    A --> F
    F --> M
    
    subgraph External Services
        T[Google OAuth]
        U[File Storage]
        V[Video Streaming]
        W[Video Processing]
        X[OpenAI API]
    end
    
    G --> T
    H --> U
    H --> V
    K --> W
    L --> X
```

### Component Hierarchy
```mermaid
graph TD
    A[App Layout] --> B[App Topbar]
    A --> C[App Sidebar]
    A --> D[Main Content]
    
    D --> E[Page Router]
    
    E --> F[Course Catalog]
    E --> G[Course Player]
    E --> H[Admin Panel]
    E --> I[Auth Pages]
    
    F --> J[Course Card]
    F --> K[Course Grid]
    F --> L[Search & Filter]
    
    G --> M[Video Player]
    G --> N[Transcript Panel]
    G --> O[Bookmarks Panel]
    G --> P[Progress Tracker]
    G --> Q[Transcript Chat]
    
    H --> R[Course Management]
    H --> S[User Management]
    H --> T[Analytics Dashboard]
    H --> U[Course Content Admin]
    
    I --> V[Login Form]
    I --> W[OAuth Handler]
    
    subgraph Course Content Admin Components
        U --> X[Content List]
        U --> Y[Content Editor]
        U --> Z[Video Uploader]
        U --> AA[Bulk Operations]
        U --> BB[Transcript Manager]
    end
    
    subgraph Transcript Chat Components
        Q --> CC[Chat Interface]
        Q --> DD[Message History]
        Q --> EE[Question Input]
        Q --> FF[AI Suggestions]
        Q --> GG[Auto Bookmarking]
    end
    
    subgraph Shared Components
        HH[Loading Spinner]
        II[Modal Dialog]
        JJ[Pagination]
        KK[Theme Switcher]
    end
    
    F --> HH
    G --> HH
    H --> HH
    U --> HH
    Q --> HH
```

### Data Flow Diagram
```mermaid
sequenceDiagram
    participant U as User
    participant C as Component
    participant S as Service
    participant A as API
    participant B as Backend
    participant D as Database
    
    U->>C: User Action
    C->>S: Service Call
    S->>A: API Request
    A->>B: Backend Processing
    B->>D: Database Query
    D->>B: Query Results
    B->>A: API Response
    A->>S: Service Response
    S->>C: State Update
    C->>U: UI Update
    
    Note over C,S: Context Updates<br/>Automatically Propagate
```

### Authentication Sequence
```mermaid
sequenceDiagram
    participant U as User
    participant C as Login Component
    participant A as Auth Context
    participant S as Auth Service
    participant B as Backend API
    participant G as Google OAuth
    
    U->>C: Initiate Login
    C->>G: Redirect to OAuth
    G->>B: OAuth Callback
    B->>B: Validate User
    B->>S: Return JWT Token
    S->>A: Store Token & User Data
    A->>C: Update Auth State
    C->>U: Redirect to Dashboard
    
    Note over A,S: Token automatically<br/>injected in all API calls
```

### Course Content Management Flow
```mermaid
stateDiagram-v2
    [*] --> ContentDashboard
    ContentDashboard --> ContentList: View All Content
    ContentList --> ContentEditor: Edit Item
    ContentList --> ContentUpload: Add New
    
    state ContentEditor {
        [*] --> EditMetadata
        EditMetadata --> UploadVideo
        UploadVideo --> EditTranscript
        EditTranscript --> SetThumbnail
        SetThumbnail --> PreviewContent
        PreviewContent --> [*]
    }
    
    state ContentUpload {
        [*] --> SelectCourse
        SelectCourse --> UploadFiles
        UploadFiles --> ProcessVideos
        ProcessVideos --> GenerateTranscripts
        GenerateTranscripts --> PublishContent
        PublishContent --> [*]
    end
    
    state BulkOperations {
        [*] --> SelectMultiple
        SelectMultiple --> BatchEdit
        BatchEdit --> BulkUpdate
        BulkUpdate --> StatusUpdate
        StatusUpdate --> [*]
    end
```

### Database Schema Relations
```mermaid
erDiagram
    USERS ||--o{ COURSES : creates
    USERS ||--o{ PROGRESS : has
    USERS ||--o{ BOOKMARKS : creates
    USERS ||--o{ CHAT_HISTORY : has
    COURSES ||--o{ COURSE_CONTENT : contains
    COURSES ||--o{ PROGRESS : tracks
    COURSE_CONTENT ||--o{ BOOKMARKS : referenced_in
    COURSE_CONTENT ||--o{ CONTENT_METADATA : has
    COURSE_CONTENT ||--o{ CHAT_HISTORY : related_to
    
    USERS {
        string id PK
        string email
        string name
        string role
        datetime created_at
    }
    
    COURSES {
        string id PK
        string title
        string description
        string instructor_id FK
        string thumbnail_url
        string status
        datetime created_at
    }
    
    COURSE_CONTENT {
        string id PK
        string course_id FK
        string title
        string video_url
        string transcript
        integer duration
        integer order_index
        string status
        datetime created_at
        datetime updated_at
        string created_by FK
    }
    
    CONTENT_METADATA {
        string id PK
        string content_id FK
        string video_format
        integer file_size
        string resolution
        string thumbnail_url
        string processing_status
        json transcript_data
        datetime processed_at
    }
    
    PROGRESS {
        string id PK
        string user_id FK
        string course_id FK
        string content_id FK
        float progress_percentage
        datetime last_accessed
        datetime completed_at
    }
    
    BOOKMARKS {
        string id PK
        string user_id FK
        string course_id FK
        string content_id FK
        string note
        integer timestamp
        string source
        datetime created_at
    }
    
    CHAT_HISTORY {
        string id PK
        string user_id FK
        string content_id FK
        string question
        string answer
        json context_data
        boolean bookmarked
        datetime created_at
    }
```

## 🔌 API Documentation

### AI Transcript Chat Endpoints (NEW)
```
// Transcript Chat API
POST   /api/v1/ai/chat/question              # Ask question about transcript
GET    /api/v1/ai/chat/history/:contentId    # Get chat history for content
DELETE /api/v1/ai/chat/history/:id           # Delete chat message
POST   /api/v1/ai/chat/bookmark              # Bookmark AI response
GET    /api/v1/ai/suggestions/:contentId     # Get AI bookmark suggestions

// Transcript Analysis
POST   /api/v1/ai/analyze/transcript         # Analyze transcript for key points
GET    /api/v1/ai/summary/:contentId         # Get AI-generated summary
POST   /api/v1/ai/extract/keywords           # Extract keywords from transcript
```

### Course Content Admin Endpoints (NEW)
```
// Course Content Management
GET    /api/v1/admin/content                  # List all course content with filters
GET    /api/v1/admin/content/:id              # Get specific content details
POST   /api/v1/admin/content                  # Create new course content
PUT    /api/v1/admin/content/:id              # Update course content
DELETE /api/v1/admin/content/:id              # Delete course content

// Bulk Operations
POST   /api/v1/admin/content/bulk-update      # Bulk update content status
POST   /api/v1/admin/content/bulk-delete      # Bulk delete content
POST   /api/v1/admin/content/reorder          # Reorder content items

// Video Processing
POST   /api/v1/admin/content/upload-video     # Upload video file
POST   /api/v1/admin/content/process/:id      # Process video (transcoding, thumbnails)
GET    /api/v1/admin/content/processing-status/:id  # Check processing status

// Transcript Management
POST   /api/v1/admin/content/transcript/:id   # Upload transcript
PUT    /api/v1/admin/content/transcript/:id   # Update transcript
POST   /api/v1/admin/content/generate-transcript/:id  # Auto-generate transcript

// Content Statistics
GET    /api/v1/admin/content/stats            # Get content statistics
GET    /api/v1/admin/content/usage/:id        # Get content usage analytics
```

### Course Service Endpoints
```
// Course Management
GET    /api/v1/courses              # List courses with pagination
GET    /api/v1/courses/:id          # Get course details
POST   /api/v1/courses              # Create new course
PUT    /api/v1/courses/:id          # Update course
DELETE /api/v1/courses/:id          # Delete course

// Course Content
GET    /api/v1/courses/:id/contents # Get course videos/content
GET    /api/v1/course-contents/:id  # Get specific content

// Bookmarks
GET    /api/v1/bookmarks           # Get user bookmarks
POST   /api/v1/bookmarks           # Create bookmark
PUT    /api/v1/bookmarks/:id       # Update bookmark
DELETE /api/v1/bookmarks/:id       # Delete bookmark

// Progress Tracking
GET    /api/v1/continue-watching/user/:userId # Get progress
POST   /api/v1/continue-watching             # Update progress
```

### Authentication Endpoints
```
// OAuth
GET    /auth/google/login          # Initiate Google OAuth
GET    /auth/callback              # OAuth callback handler

// User Management
GET    /auth/me                    # Get current user
POST   /auth/logout                # Logout user

// Token Management
POST   /auth/refresh-token         # Refresh access token
POST   /auth/revoke-token          # Revoke refresh token
```

## 🚀 Deployment

### Production Build
```bash
# Build the application
npm run build

# Start production server
npm start
```

### Docker Production
```bash
# Build and run with Docker
docker-compose -f docker-compose.prod.yml up --build -d
```

### Environment Variables for Production
```
NEXT_PUBLIC_API_URL=https://your-api-domain.com/api/v1
NEXTAUTH_URL=https://your-domain.com
NEXTAUTH_SECRET=your-production-secret
OPENAI_API_KEY=your-openai-api-key
JWT_REFRESH_SECRET=your-refresh-token-secret
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d
```

## 📝 Change Log

### Version 1.7.0 [Date: 2025-12-11]

#### 🎯 Major Feature: AI Video Transcript Chat
**Intelligent chat interface for interactive transcript analysis and learning assistance**

##### Core Features
- **Real-time Q&A**: Ask questions about video content and get AI-powered answers
- **Context-Aware Responses**: AI understands video transcript context and timestamps
- **Smart Bookmark Suggestions**: AI suggests relevant timestamps for bookmarking
- **Conversation History**: Save and revisit chat conversations for each video
- **Answer Bookmarking**: Bookmark AI answers for future reference

##### Technical Implementation
```typescript
// TranscriptChat Component Architecture
interface TranscriptChat {
  messages: ChatMessage[];
  sendQuestion(question: string): Promise<void>;
  bookmarkAnswer(messageId: string): void;
  clearHistory(): void;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  bookmarked: boolean;
  context?: {
    videoId: string;
    transcriptSegment: string;
    suggestedBookmarks: Array<{timestamp: number, reason: string}>;
  };
}
```

##### Integration Points
- **Video Player Synchronization**: Chat context updates with current video position
- **Bookmark System Integration**: Seamless bookmark creation from AI suggestions
- **Event Bus Communication**: Real-time updates through BookmarkEventBus
- **Transcript Analysis**: Intelligent processing of video transcripts

##### AI Capabilities
- **Content Summarization**: Generate concise summaries of video segments
- **Question Answering**: Answer specific questions about video content
- **Concept Explanation**: Clarify complex topics mentioned in videos
- **Learning Recommendations**: Suggest related materials and resources
- **Timestamp Extraction**: Identify key moments for bookmarking

#### 🎯 Enhanced Feature: Smart Bookmark System
**AI-powered bookmark suggestions and intelligent bookmark management**

##### AI-Powered Suggestions
- **Automatic Timestamp Detection**: AI identifies important moments in transcripts
- **Contextual Bookmarking**: Suggestions based on learning patterns and content type
- **Smart Categorization**: Auto-tag bookmarks by topic and importance
- **Duplicate Prevention**: AI detects and prevents duplicate bookmarks

##### Enhanced Bookmark Features
- **Rich Bookmark Notes**: Support for formatted notes with links and tags
- **Bookmark Collections**: Organize bookmarks into custom collections
- **Searchable Bookmarks**: Full-text search across all bookmark notes
- **Export Functionality**: Export bookmarks as study guides or review sheets

##### Technical Enhancements
- **Enhanced Event Bus**: New `ai-bookmark-suggestion` event type
- **Bookmark Analytics**: Track bookmark usage and effectiveness
- **Batch Operations**: Process multiple bookmarks simultaneously
- **Offline Support**: Local storage for bookmark drafts

#### UI/UX Improvements
- **Integrated Chat Interface**: Seamless chat panel within course player
- **Visual Feedback**: Animated transitions for AI responses
- **Responsive Design**: Mobile-optimized chat interface
- **Accessibility**: Screen reader support for chat interactions
- **Performance**: Optimized AI response streaming

#### Security & Privacy
- **Data Encryption**: Secure transmission of transcript data
- **User Privacy**: Optional anonymous chat mode
- **API Rate Limiting**: Protected AI service endpoints
- **Data Retention**: Configurable chat history retention policies

#### Performance Optimizations
- **Lazy Loading**: On-demand loading of chat history
- **Caching**: Intelligent caching of frequent AI responses
- **Background Processing**: Non-blocking AI operations
- **Bundle Optimization**: Reduced initial load size

### Version 1.6.0 [Date: 2025-12-07]

#### 🎯 Complete Revamp: My Courses Page
**Major UI/UX overhaul for enhanced course management experience**

##### Visual Redesign
- **Modern Card Layout**: Redesigned course cards with gradient borders and shadow effects
- **Progress Visualization**: Circular progress indicators with percentage display
- **Hover Effects**: Interactive animations with scale transforms and color transitions
- **Responsive Grid**: Flexible grid system adapting from 1 to 4 columns based on screen size
- **Enhanced Typography**: Improved readability with optimized font sizing and spacing

##### Functional Improvements
- **Smart Filtering**: Multi-criteria filtering by status (All, In Progress, Completed, Not Started)
- **Quick Actions**: Hover-revealed action buttons for course management
- **Status Badges**: Color-coded badges indicating course completion status
- **Progress Tracking**: Visual representation of completion percentage per course
- **Empty States**: User-friendly illustrations and messages for empty course lists

##### Technical Enhancements
- **Optimized Performance**: Reduced re-renders with memoization and virtualization
- **CSS-in-JS**: Implemented styled-components for dynamic styling
- **Accessibility**: Improved ARIA labels and keyboard navigation
- **Loading States**: Skeleton loaders for improved perceived performance
- **Error Handling**: Graceful error states with retry functionality

#### 🎨 Enhanced UI/UX: Course Bookmarks
**Redesigned bookmark system for better usability and visual appeal**

##### Visual Improvements
- **Modern Tag Design**: Redesigned bookmark tags with gradient backgrounds and subtle shadows
- **Interactive Elements**: Hover effects with color transitions and scale animations
- **Timestamp Format**: Improved timestamp display with monospace font for better readability
- **Icon Integration**: Enhanced bookmark icons with tooltips and visual feedback
- **Color Coding**: Color-based categorization for different bookmark types

##### User Experience
- **Drag-and-Drop**: Reorder bookmarks with intuitive drag-and-drop interface
- **Context Menu**: Right-click context menu for quick bookmark actions
- **Batch Operations**: Select multiple bookmarks for batch deletion or tagging
- **Search & Filter**: Filter bookmarks by course, date, or custom tags
- **Export Functionality**: Export bookmarks as JSON or CSV for external use

##### Integration Enhancements
- **Real-time Sync**: Instant synchronization between bookmark sidebar and video player
- **Visual Feedback**: Animated transitions when playing from bookmarks
- **Smart Positioning**: Auto-scroll to bring active bookmark into view
- **Keyboard Shortcuts**: Quick navigation using keyboard shortcuts (Ctrl+B to bookmark)
- **Undo/Redo**: Support for undo/redo operations on bookmark modifications

##### Performance Optimizations
- **Virtual Scrolling**: Efficient rendering for large bookmark collections
- **Lazy Loading**: On-demand loading of bookmark transcripts
- **Caching**: Local storage caching for faster bookmark retrieval
- **Optimized Event Handling**: Reduced event listeners for better performance

#### Technical Updates
- **Component Refactoring**: Modular component architecture with better separation of concerns
- **State Management**: Improved React context patterns for shared state
- **TypeScript Enhancements**: Stricter type definitions and interface segregation
- **Testing Coverage**: Increased unit and integration test coverage
- **Bundle Size Reduction**: Tree-shaking and code splitting optimizations

### Version 1.5.0 [Date: 2025-12-06]

#### 🎯 Major Feature: Real-time Bookmark Event System
**Implemented BookmarkEventBus for seamless component communication**

##### Core Architecture
```typescript
// Centralized event bus for bookmark-related communication
class BookmarkEventBus {
  emit(event: string, data: any)          // Publish events
  subscribe(event: string, callback)      // Subscribe to events
  unsubscribe(event: string, callback)    // Clean up subscriptions
}
```

##### Event Types
- **bookmark-added**: Triggered when a new bookmark is created
- **bookmark-updated**: Triggered when existing bookmarks are modified
- **bookmark-deleted**: Triggered when bookmarks are removed
- **play-from-bookmark**: Triggered to play video from specific timestamp

##### Component Integration

**VideoList Component:**
- Emits `bookmark-added` and `bookmark-updated` events when users create/modify bookmarks
- Real-time synchronization with CourseBookmarks component
- Prevents duplicate transcript text bookmarks

**CoursePlayer Component:**
- Subscribes to `play-from-bookmark` events
- Automatically seeks video to specified timestamp (e.g., "00:41")
- Updates transcript highlighting to match current position
- Smooth scrolling to bring video player into view

**CourseBookmarks Component:**
- Subscribes to `bookmark-added`, `bookmark-updated`, and `bookmark-deleted` events
- Automatically refreshes bookmark list when changes occur
- Emits `play-from-bookmark` events when users click play on bookmark tags
- Enhanced tag format: `[00:41] - transcript text`

##### Benefits
- **Decoupled Architecture**: Components communicate without direct dependencies
- **Real-time Updates**: UI stays synchronized across different parts of the application
- **Improved UX**: Seamless playback from bookmarks with visual feedback
- **Scalable**: Easy to add new components that need to react to bookmark events
- **Maintainable**: Centralized event handling simplifies debugging

#### Enhanced Features
- **Bookmark Tag Format**: Standardized `[timestamp] - text` format for better readability
- **Visual Feedback**: Animated play buttons and highlight states during bookmark playback
- **Error Handling**: Comprehensive error handling with toast notifications
- **Performance**: Efficient event subscription management with cleanup

#### Fixed
- **Event Listener Memory Leaks**: Proper cleanup of event subscriptions on component unmount
- **Race Conditions**: Fixed timing issues in bookmark creation and playback
- **Duplicate Events**: Prevented multiple event emissions for same actions
- **Type Safety**: Improved TypeScript definitions for event data

#### Technical Improvements
- **Event Debugging**: Added console logging for development debugging
- **Global Access**: Made BookmarkEventBus available on window for debugging
- **Documentation**: Comprehensive code comments and usage examples
- **Testing**: Added event flow validation in development mode

### [Date: 2025-12-04]

#### Added
- **Refresh Token Functionality**: Implemented secure refresh token rotation with automatic token renewal
  - **Token Rotation**: Refresh tokens are rotated on each use for enhanced security
  - **Automatic Renewal**: Silent token refresh before expiration without user interruption
  - **Token Revocation**: Ability to revoke refresh tokens on logout or suspicious activity
  - **Concurrent Session Management**: Support for multiple device sessions with independent token management
  - **Token Blacklisting**: Invalidated tokens are blacklisted to prevent reuse

- **Real-time Notifications**: Toast notifications for course updates, bookmark confirmations, and admin actions
- **Enhanced Search**: Fuzzy search with auto-suggestions across courses, content, and users
- **Dark Mode Persistence**: User theme preference saved to localStorage and synced across sessions
- **Accessibility Audit Tools**: Integrated axe-core for automated accessibility testing during development
- **Performance Monitoring**: Added Web Vitals tracking and performance budget alerts
- **Offline Support**: Service worker for caching course content and enabling offline access to recently viewed materials

#### Enhanced
- **Authentication Security**: Improved JWT token handling with refresh token support
- **Session Management**: Extended user sessions with secure token refresh mechanism
- **Video Player Performance**: Lazy loading for video transcripts and optimized buffering
- **Admin Dashboard Charts**: Interactive data visualizations with filtering and export options
- **Mobile Navigation**: Bottom navigation bar for mobile users with swipe gestures
- **Form Validation**: Real-time validation with visual feedback for all input forms
- **Error Boundary Improvements**: Enhanced error recovery and user guidance for component failures

#### Fixed
- **Authentication Token Refresh**: Fixed silent token refresh race conditions and implemented proper token rotation
- **Memory Leaks**: Resolved React effect cleanup issues in course player and infinite scroll
- **Video Playback Synchronization**: Improved alignment between video playback and transcript highlighting
- **Cross-browser Compatibility**: Fixed styling issues in Safari and Firefox
- **TypeScript Strict Mode**: Resolved all strict mode violations and improved type safety

#### Technical Updates
- **Updated Dependencies**: Upgraded to Next.js 14.2, React 18.3, and latest PrimeReact
- **Bundle Optimization**: Reduced initial bundle size by 18% through code splitting
- **Improved Build Times**: 25% faster build times through caching optimizations
- **Enhanced API Security**: Added rate limiting and request validation middleware
- **Database Indexing**: Optimized MongoDB indexes for faster query performance
- **Auth Service Enhancement**: 
  - Added `refreshToken` and `revokeToken` methods to auth service
  - Implemented secure HTTP-only cookie storage for refresh tokens
  - Added automatic token refresh interceptor to API client
  - Enhanced token validation with proper error handling

### [Date: 2025-12-01]

#### Added
- **Course Content Admin Interface**: Complete admin panel for managing course videos, transcripts, and learning materials
- **Advanced Content Editor**: Rich text editor with video preview and metadata management
- **Bulk Operations**: Support for batch updates, deletions, and status changes
- **Video Processing Pipeline**: Automated video transcoding and thumbnail generation
- **Transcript Management**: Upload, edit, and auto-generate video transcripts
- **Content Reordering**: Drag-and-drop interface for arranging course materials
- **Processing Status Tracking**: Real-time monitoring of video processing jobs
- **Usage Analytics**: Detailed statistics on content engagement and performance
- **Admin Dashboard**: Dedicated content management dashboard with search and filters

#### Technical Implementation
- **New API Endpoints**: Comprehensive REST API for content management
- **Content Service Layer**: Dedicated service for handling video processing
- **Database Schema**: Enhanced content tables with metadata and processing info
- **React Components**: Modular admin components with PrimeReact
- **File Upload System**: Robust multi-part upload with progress tracking
- **Background Jobs**: Queue-based processing for video encoding
- **Permission System**: Role-based access control for content management

#### Enhanced
- **Admin Navigation**: Updated sidebar with content management section
- **Responsive Design**: Mobile-friendly admin interface
- **Error Handling**: Comprehensive error states and user feedback
- **Performance**: Optimized loading and caching for content lists
- **Accessibility**: ARIA labels and keyboard navigation for admin tools

### [Date: 2025-11-30]

#### Added
- **Text Truncation with Read More**: 5-line description preview with "Read more" functionality
- **HTML Helper Utilities**: `htmlHelper.ts` with text processing functions
- **Auto-play First Video**: Course player automatically starts first video on page load
- **Sortable Course Table**: Merged course & description columns with multi-column sorting
- **Enhanced Course Cards**: Consistent 5-line description formatting across all views

#### Fixed
- **Duplicate Key Warnings**: Resolved React key conflicts in infinite scrolling
- **Course Loading Issues**: Fixed duplicate course loading and state management
- **Image Layout**: Fixed 128px image sizing with 20px spacing in table view
- **Scroll Loading**: Improved infinite scroll detection and loading logic
- **Performance**: Optimized re-renders and state updates

#### Enhanced
- **User Experience**: Consistent description formatting across table and card views
- **Responsive Design**: Better mobile layout for course listings
- **Accessibility**: Improved keyboard navigation and screen reader support
- **Code Quality**: Better TypeScript types and component structure

#### Technical Updates
- **Utility Functions**: Added comprehensive text processing utilities
- **State Management**: Improved course loading and deduplication logic
- **Component Architecture**: Better separation of concerns and reusability
- **Error Handling**: Enhanced error boundaries and loading states

### [Date: 2025-11-28]
#### Added
- Comprehensive README documentation with UML diagrams
- Theme configuration documentation
- API endpoint documentation
- Project structure overview
- Development and deployment guides

#### Enhanced
- Documentation structure and organization
- Installation instructions
- Feature descriptions
- Component architecture diagrams

#### Technical Updates
- Added detailed type definitions
- Improved service layer documentation
- Enhanced context usage examples
- Better development workflow documentation

## 🤝 Contributing
1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License
This project is licensed under the MIT License - see the LICENSE.md file for details.

## 🆘 Support
For support and questions:
- Check the troubleshooting guide
- Review existing GitHub issues
- Create a new issue with detailed description

Built with ❤️ using Next.js, React, and PrimeReact
```
