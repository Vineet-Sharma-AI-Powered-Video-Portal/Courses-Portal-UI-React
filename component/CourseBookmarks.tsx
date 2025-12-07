import { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import { SectionBookmark } from '@/types/course';
import { courseService } from '@/services/courseService';
import { useAuth } from '@/context/AuthContext';
import { bookmarkEventBus } from '@/utils/BookmarkEventBus';
// import { ConfirmDialog, confirmDialog } from 'primereact/confirmdialog';
import { ConfirmDialog, confirmDialog } from 'primereact/confirmdialog'; // Remove ConfirmDialog

import { showToast } from '@/component/ToastProvider';

interface CourseBookmarksProps {
  courseId: string;
  onPlayFromBookmark?: (timestamp: string) => void;
  bookmarksUpdated?: number;
}

interface BookmarkTag {
  position: string;
  text: string;
}

interface SortOption {
  field: 'position' | 'updatedAt';
  direction: 'asc' | 'desc';
}

interface InlineEditFieldProps {
  value: string;
  onSave: (value: string) => void;
  onCancel: () => void;
  placeholder?: string;
  multiline?: boolean;
}

const InlineEditField = ({ value, onSave, onCancel, placeholder = '', multiline = false }: InlineEditFieldProps) => {
  const [editValue, setEditValue] = useState(value);
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement>(null);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
      if (multiline) {
        (inputRef.current as HTMLTextAreaElement).select();
      }
    }
  }, [multiline]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey && !multiline) {
      e.preventDefault();
      handleSave();
    } else if (e.key === 'Escape') {
      onCancel();
    }
  };

  const handleSave = () => {
    onSave(editValue);
  };

  const handleBlur = () => {
    setTimeout(() => {
      handleSave();
    }, 100);
  };

  if (multiline) {
    return (
      <textarea
        ref={inputRef as React.RefObject<HTMLTextAreaElement>}
        value={editValue}
        onChange={(e) => setEditValue(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={handleBlur}
        placeholder={placeholder}
        className="w-full p-2 border-1 surface-border border-round text-sm resize-none whitespace-pre-wrap"
        rows={3}
        style={{ minHeight: '60px' }}
      />
    );
  }

  return (
    <input
      ref={inputRef as React.RefObject<HTMLInputElement>}
      type="text"
      value={editValue}
      onChange={(e) => setEditValue(e.target.value)}
      onKeyDown={handleKeyDown}
      onBlur={handleBlur}
      placeholder={placeholder}
      className="w-full p-2 border-1 surface-border border-round text-sm"
    />
  );
};

export default function CourseBookmarks({ courseId, onPlayFromBookmark, bookmarksUpdated = 0 }: CourseBookmarksProps) {
  const [bookmarks, setBookmarks] = useState<SectionBookmark[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editField, setEditField] = useState<'title' | 'notes' | null>(null);
  const [sortOption, setSortOption] = useState<SortOption>({
    field: 'position',
    direction: 'asc'
  });
  const [activeBookmarkId, setActiveBookmarkId] = useState<string | null>(null);
  const [expandedBookmarks, setExpandedBookmarks] = useState<Set<string>>(new Set());

  const { token, isAuthenticated, user, setToken, setUser } = useAuth();
  const userId = user?._id;

  const loadBookmarks = useCallback(async () => {
    if (!courseId || !userId) return;

    try {
      setLoading(true);
      setError(null);
      const bookmarksData = await courseService.getCourseBookmarks(courseId, userId);
      setBookmarks(bookmarksData);
    } catch (err) {
      console.error('Error loading bookmarks:', err);
      setError('Failed to load bookmarks.');
    } finally {
      setLoading(false);
    }
  }, [courseId, userId]);

  // Initial load
  useEffect(() => {
    loadBookmarks();
  }, [loadBookmarks]);

  // Reload when bookmarksUpdated prop changes
  useEffect(() => {
    if (bookmarksUpdated > 0) {
      loadBookmarks();
    }
  }, [bookmarksUpdated, loadBookmarks]);

  // Subscribe to bookmark events
  useEffect(() => {
    console.log('CourseBookmarks: Setting up event listeners for course:', courseId);

    const unsubscribeAdded = bookmarkEventBus.subscribe('bookmark-added', (event, data) => {
      console.log('Bookmark added event received:', data);
      if (data.courseId === courseId) {
        loadBookmarks();
      }
    });

    const unsubscribeUpdated = bookmarkEventBus.subscribe('bookmark-updated', (event, data) => {
      console.log('Bookmark updated event received:', data);
      if (data.courseId === courseId) {
        loadBookmarks();
      }
    });

    const unsubscribeDeleted = bookmarkEventBus.subscribe('bookmark-deleted', (event, data) => {
      console.log('Bookmark deleted event received:', data);
      if (data.courseId === courseId) {
        loadBookmarks();
      }
    });

    return () => {
      unsubscribeAdded();
      unsubscribeUpdated();
      unsubscribeDeleted();
    };
  }, [courseId, loadBookmarks]);

  // Use useMemo to sort bookmarks efficiently
  const sortedBookmarks = useMemo(() => {
    return [...bookmarks].sort((a, b) => {
      if (sortOption.field === 'position') {
        const posA = a.position || 0;
        const posB = b.position || 0;
        if (posA !== posB) {
          return sortOption.direction === 'asc' ? posA - posB : posB - posA;
        }
      }

      const getDate = (bookmark: SectionBookmark): Date => {
        const dateStr = typeof bookmark.updatedAt === 'string'
          ? bookmark.updatedAt
          : bookmark.updatedAt?.$date;
        return new Date(dateStr || 0);
      };

      const dateA = getDate(a);
      const dateB = getDate(b);

      return sortOption.direction === 'asc'
        ? dateA.getTime() - dateB.getTime()
        : dateB.getTime() - dateA.getTime();
    });
  }, [bookmarks, sortOption]);

  const handleSortToggle = (field: 'position' | 'updatedAt') => {
    setSortOption(prev => ({
      field,
      direction: prev.field === field && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handleEditStart = (bookmarkId: string, field: 'title' | 'notes') => {
    setEditingId(bookmarkId);
    setEditField(field);
  };

  const handleEditSave = async (bookmarkId: string, field: 'title' | 'notes', value: string) => {
    try {
      const updatedBookmark = await courseService.updateBookmark(bookmarkId, {
        [field]: value,
        userId: userId
      });

      setBookmarks(prev =>
        prev.map(bookmark =>
          bookmark._id === bookmarkId ? updatedBookmark : bookmark
        )
      );

      bookmarkEventBus.emit('bookmark-updated', {
        courseId,
        bookmarkId,
        bookmark: updatedBookmark,
        action: 'updated'
      });

      setEditingId(null);
      setEditField(null);
    } catch (err) {
      console.error('Error updating bookmark:', err);
      setError('Failed to update bookmark.');
    }
  };

  const handleEditCancel = () => {
    setEditingId(null);
    setEditField(null);
  };

  const handleToggleActive = async (bookmarkId: string, currentActive: boolean) => {
    try {
      const updatedBookmark = await courseService.toggleBookmarkActive(bookmarkId, !currentActive, userId);

      setBookmarks(prev =>
        prev.map(bookmark =>
          bookmark._id === bookmarkId ? updatedBookmark : bookmark
        )
      );

      // Emit update event with contentId for VideoList
      bookmarkEventBus.emit('bookmark-state-changed', {
        courseId,
        bookmarkId,
        contentId: updatedBookmark.contentId,
        sectionId: updatedBookmark.sectionId,
        isActive: updatedBookmark.isActive,
        action: 'toggled-active'
      });
    } catch (err) {
      console.error('Error toggling bookmark:', err);
      setError('Failed to update bookmark status.');
    }
  };

  // FIXED: Handle delete with proper event prevention
  const handleDelete = (bookmarkId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    
    confirmDialog({
      message: 'Are you sure you want to delete this bookmark?',
      header: 'Confirm Deletion',
      icon: 'pi pi-exclamation-triangle',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        try {
          // Get bookmark details before deleting
          const bookmarkToDelete = bookmarks.find(b => b._id === bookmarkId);
          
          if (bookmarkToDelete) {
            await courseService.deleteBookmark(bookmarkId);
            setBookmarks(prev => prev.filter(bookmark => bookmark._id !== bookmarkId));
            
            // Emit delete event
            bookmarkEventBus.emit('bookmark-deleted', {
              courseId,
              bookmarkId,
              contentId: bookmarkToDelete.contentId,
              sectionId: bookmarkToDelete.sectionId,
              action: 'deleted'
            });
            
            // Show success message
            showToast('success', 'Success', 'Bookmark deleted successfully');
          }
        } catch (err) {
          console.error('Error deleting bookmark:', err);
          showToast('error', 'Error', 'Failed to delete bookmark');
        }
      },
      reject: () => {
        // Do nothing on cancel
      }
    });
  };

  // Actual delete function
  const deleteBookmark = async (bookmarkId: string) => {
    try {
      // Get bookmark details before deleting
      const bookmarkToDelete = bookmarks.find(b => b._id === bookmarkId);

      await courseService.deleteBookmark(bookmarkId);
      setBookmarks(prev => prev.filter(bookmark => bookmark._id !== bookmarkId));

      // Emit delete event with contentId for VideoList to update
      bookmarkEventBus.emit('bookmark-deleted', {
        courseId,
        bookmarkId,
        contentId: bookmarkToDelete?.contentId,
        sectionId: bookmarkToDelete?.sectionId,
        action: 'deleted'
      });
    } catch (err) {
      console.error('Error deleting bookmark:', err);
      setError('Failed to delete bookmark.');
    }
  };

  // FIXED: Handle tag delete with proper event prevention
  const handleDeleteTag = (bookmarkId: string, tagIndex: number, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    
    confirmDialog({
      message: 'Are you sure you want to remove this tag?',
      header: 'Remove Tag',
      icon: 'pi pi-exclamation-circle',
      acceptClassName: 'p-button-danger',
      accept: async () => {
        try {
          const bookmark = bookmarks.find(b => b._id === bookmarkId);
          if (!bookmark) return;

          const updatedTags = [...(bookmark.tags || [])];
          updatedTags.splice(tagIndex, 1);

          const updatedBookmark = await courseService.updateBookmark(bookmarkId, {
            tags: updatedTags,
            userId
          });

          setBookmarks(prev =>
            prev.map(b =>
              b._id === bookmarkId ? updatedBookmark : b
            )
          );

          // Emit update event
          bookmarkEventBus.emit('bookmark-updated', {
            courseId,
            bookmarkId,
            contentId: updatedBookmark.contentId,
            sectionId: updatedBookmark.sectionId,
            bookmark: updatedBookmark,
            action: 'tag-removed'
          });
          
          showToast('success', 'Success', 'Tag removed successfully');
        } catch (err) {
          console.error('Error deleting tag:', err);
          showToast('error', 'Error', 'Failed to remove tag');
        }
      },
      reject: () => {
        // Do nothing on cancel
      }
    });
  };

  // Actual tag delete function
  const deleteTag = async (bookmarkId: string, tagIndex: number) => {
    try {
      const bookmark = bookmarks.find(b => b._id === bookmarkId);
      if (!bookmark) return;

      const updatedTags = [...(bookmark.tags || [])];
      updatedTags.splice(tagIndex, 1);

      const updatedBookmark = await courseService.updateBookmark(bookmarkId, {
        tags: updatedTags,
        userId
      });

      setBookmarks(prev =>
        prev.map(b =>
          b._id === bookmarkId ? updatedBookmark : b
        )
      );

      // Emit update event
      bookmarkEventBus.emit('bookmark-updated', {
        courseId,
        bookmarkId,
        contentId: updatedBookmark.contentId,
        sectionId: updatedBookmark.sectionId,
        bookmark: updatedBookmark,
        action: 'tag-removed'
      });
    } catch (err) {
      console.error('Error deleting tag:', err);
      setError('Failed to delete tag.');
    }
  };
  
  const handlePlayFromTag = (bookmark: SectionBookmark, tag: BookmarkTag, e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    
    const timestamp = tag.position.match(/\[(.*?)\]/)?.[1] || tag.position;

    setActiveBookmarkId(tag.position);

    // NEW: Emit event to set title and section
    bookmarkEventBus.emit('set-video-details', {
      courseId,
      bookmarkId: bookmark._id,
      title: bookmark.title,
      sectionId: bookmark.sectionId,
      contentId: bookmark.contentId,
      position: bookmark.position,
      bookmarkTitle: bookmark.title
    });

    // NEW: Emit event to set active video in VideoList
    bookmarkEventBus.emit('set-active-video', {
      courseId,
      contentId: bookmark.contentId,
      sectionId: bookmark.sectionId
    });

    // Emit event for CoursePlayer to play from bookmark
    bookmarkEventBus.emit('play-from-bookmark', {
      courseId,
      timestamp,
      position: tag.position,
      action: 'play',
      contentId: bookmark.contentId
    });

    if (onPlayFromBookmark) {
      onPlayFromBookmark(timestamp);
    } else {
      showToast('info', 'Playing from Bookmark', `Seeking to timestamp: ${timestamp}`);
    }

    setTimeout(() => {
      const videoPlayer = document.querySelector('.video-player-container');
      if (videoPlayer) {
        videoPlayer.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        });
      }
    }, 300);

    setTimeout(() => {
      setActiveBookmarkId(null);
    }, 2000);
  };

  const toggleBookmarkExpand = (bookmarkId: string) => {
    setExpandedBookmarks(prev => {
      const newSet = new Set(prev);
      if (newSet.has(bookmarkId)) {
        newSet.delete(bookmarkId);
      } else {
        newSet.add(bookmarkId);
      }
      return newSet;
    });
  };

  const handleExportBookmarks = () => {
    const exportData = {
      exportedAt: new Date().toISOString(),
      courseId: courseId,
      totalBookmarks: bookmarks.length,
      bookmarks: bookmarks.map(bookmark => ({
        title: bookmark.title,
        notes: bookmark.notes,
        position: bookmark.position,
        tags: bookmark.tags || [],
        isActive: bookmark.isActive,
        createdAt: bookmark.createdAt,
        updatedAt: bookmark.updatedAt
      }))
    };

    const dataStr = JSON.stringify(exportData, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `bookmarks-${courseId}-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const formatDate = (dateString: string | { $date: string }): string => {
    try {
      const date = typeof dateString === 'string' ? dateString : dateString.$date;
      return new Date(date).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });
    } catch {
      return 'Unknown date';
    }
  };

  const formatTimeAgo = (dateString: string | { $date: string }): string => {
    try {
      const date = typeof dateString === 'string' ? dateString : dateString.$date;
      const now = new Date();
      const then = new Date(date);
      const diffMs = now.getTime() - then.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      const diffHours = Math.floor(diffMins / 60);
      const diffDays = Math.floor(diffHours / 24);

      if (diffMins < 1) return 'just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays < 7) return `${diffDays}d ago`;
      return formatDate(dateString);
    } catch {
      return 'Unknown time';
    }
  };

  // Get first line of notes for display in header
  const getNotePreview = (notes: string): string => {
    if (!notes) return '';
    const firstLine = notes.split('\n')[0].trim();
    return firstLine.length > 50 ? firstLine.substring(0, 47) + '...' : firstLine;
  };

  const activeCount = sortedBookmarks.filter(bookmark => bookmark.isActive).length;
  const totalCount = sortedBookmarks.length;

  if (loading) {
    return (
      <div className="flex align-items-center justify-content-center min-h-6rem">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-3 border-round border-1 surface-border border-red-300 bg-red-50">
        <div className="text-red-800 text-sm">{error}</div>
        <button
          onClick={() => window.location.reload()}
          className="p-button p-component p-button-outlined p-button-danger mt-2 p-button-sm"
        >
          <span className="p-button-label">Retry</span>
        </button>
      </div>
    );
  }

  if (bookmarks.length === 0) {
    return (
      <div className="text-center py-4">
        <i className="pi pi-bookmark text-4xl text-color-secondary mb-2"></i>
        <p className="text-color-secondary m-0 text-sm">No bookmarks yet for this course.</p>
        <p className="text-xs text-color-secondary mt-1">Bookmark videos while watching to see them here.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-column gap-3">
      {/* FIXED: Only ONE ConfirmDialog at root level */}
      <ConfirmDialog />
      
      {/* Compact Header */}
      <div className="flex align-items-center justify-content-between">
        <div className="flex align-items-center gap-2">
          <h5 className="font-semibold text-900 m-0 text-sm">
            Bookmarks ({activeCount}/{totalCount})
          </h5>
        </div>

        <div className="flex align-items-center gap-1">
          <button
            onClick={() => handleSortToggle('position')}
            className={`p-button p-component p-button-text p-button-plain p-button-sm ${sortOption.field === 'position' ? 'text-primary-600' : 'text-color-secondary'}`}
            title="Sort by position"
          >
            <i className={`pi ${sortOption.field === 'position'
              ? sortOption.direction === 'asc' ? 'pi-sort-amount-up-alt' : 'pi-sort-amount-down-alt'
              : 'pi-sort-alt'
              } text-xs`}></i>
          </button>

          <button
            onClick={() => handleSortToggle('updatedAt')}
            className={`p-button p-component p-button-text p-button-plain p-button-sm ${sortOption.field === 'updatedAt' ? 'text-primary-600' : 'text-color-secondary'}`}
            title="Sort by date"
          >
            <i className={`pi ${sortOption.field === 'updatedAt'
              ? sortOption.direction === 'asc' ? 'pi-sort-amount-up-alt' : 'pi-sort-amount-down-alt'
              : 'pi-sort-alt'
              } text-xs`}></i>
          </button>

          <button
            onClick={handleExportBookmarks}
            className="p-button p-component p-button-text p-button-sm"
            title="Export bookmarks"
          >
            <i className="pi pi-download text-xs"></i>
          </button>
        </div>
      </div>

      {/* Bookmarks List */}
      <div className="flex flex-column gap-2">
        {sortedBookmarks.map((bookmark) => {
          const isExpanded = expandedBookmarks.has(bookmark._id);
          const tagsCount = bookmark.tags?.length || 0;
          const notePreview = getNotePreview(bookmark.notes || '');

          return (
            <div
              key={bookmark._id}
              className={`border-round border-1 surface-border p-3 transition-all transition-duration-150 cursor-pointer hover:surface-hover ${bookmark.isActive ? 'bg-white' : 'bg-gray-50 opacity-60'
                }`}
              onClick={() => toggleBookmarkExpand(bookmark._id)}
              style={{ position: 'relative' }}
            >
              {/* Main Content - Entire area is clickable */}
              <div className="flex align-items-start justify-content-between">
                {/* Left side: Bookmark icon and content */}
                <div 
                  className="flex align-items-start gap-2 flex-1 min-w-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleBookmarkExpand(bookmark._id);
                  }}
                  style={{ cursor: 'pointer' }}
                >
                  <i
                    className={`pi pi-bookmark text-sm mt-0.5 ${bookmark.isActive ? 'text-yellow-500' : 'text-color-secondary'
                      }`}
                    title={bookmark.isActive ? 'Active bookmark' : 'Inactive bookmark'}
                  ></i>

                  <div className="flex-1 min-w-0">
                    {/* Title */}
                    <div className="font-medium text-sm text-900 truncate" title={bookmark.title}>
                      {bookmark.title}
                    </div>
                    
                    {/* Single line info - ALL IN ONE LINE */}
                    <div className="text-xs text-color-secondary mt-0.5">
                      <span className="whitespace-nowrap">
                        <span>Pos: {bookmark.position}</span>
                        <span className="mx-1">•</span>
                        <span>{formatTimeAgo(bookmark.updatedAt)}</span>
                        
                        {notePreview && (
                          <>
                            <span className="mx-1">-</span>
                            <span className="font-semibold text-700">{notePreview}</span>
                          </>
                        )}
                        
                        {tagsCount > 0 && (
                          <>
                            <span className="mx-1">•</span>
                            <span className="inline-flex align-items-center gap-1">
                              <i className="pi pi-tag text-2xs"></i>
                              <span>{tagsCount}</span>
                            </span>
                          </>
                        )}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right side: Action icons - Properly aligned */}
                <div 
                  className="flex align-items-center gap-1 ml-2 flex-shrink-0"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                  }}
                  onMouseDown={(e) => e.stopPropagation()}
                >
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      handleToggleActive(bookmark._id, bookmark.isActive);
                    }}
                    className={`p-button p-component p-button-text p-button-plain p-button-sm ${bookmark.isActive ? 'text-green-500' : 'text-color-secondary'
                      }`}
                    title={bookmark.isActive ? 'Disable bookmark' : 'Enable bookmark'}
                    onMouseDown={(e) => e.stopPropagation()}
                  >
                    <i className={`pi ${bookmark.isActive ? 'pi-eye' : 'pi-eye-slash'} text-xs`}></i>
                  </button>

                  {/* FIXED: Added event parameter */}
                  <button
                    onClick={(e) => handleDelete(bookmark._id, e)}
                    className="p-button p-component p-button-text p-button-plain p-button-sm text-red-500 hover:text-red-700"
                    title="Delete bookmark"
                    onMouseDown={(e) => e.stopPropagation()}
                  >
                    <i className="pi pi-trash text-xs"></i>
                  </button>

                  <i 
                    className={`pi pi-chevron-${isExpanded ? 'down' : 'right'} text-color-secondary text-xs`}
                    title={isExpanded ? 'Collapse' : 'Expand'}
                  ></i>
                </div>
              </div>

              {/* Expanded Content */}
              {isExpanded && (
                <div 
                  className="mt-3 border-top-1 surface-border pt-3"
                  onClick={(e) => e.stopPropagation()}
                >
                  {/* Notes Section - Full edit */}
                  <div className="mb-3">
                    <div className="text-xs text-color-secondary mb-1">Notes</div>
                    {editingId === bookmark._id && editField === 'notes' ? (
                      <div className="mb-2">
                        <InlineEditField
                          value={bookmark.notes || ''}
                          onSave={(value) => handleEditSave(bookmark._id, 'notes', value)}
                          onCancel={handleEditCancel}
                          placeholder="Add your notes..."
                          multiline={true}
                        />
                      </div>
                    ) : (
                      <div
                        className={`text-sm p-2 border-round cursor-pointer hover:surface-100 whitespace-pre-wrap ${!bookmark.notes ? 'text-color-secondary italic' : 'text-900'
                          }`}
                        onClick={() => handleEditStart(bookmark._id, 'notes')}
                        title="Click to edit notes"
                      >
                        {bookmark.notes || 'No notes added...'}
                        <i className="pi pi-pencil ml-2 text-xs text-color-secondary"></i>
                      </div>
                    )}
                  </div>

                  {/* Tags Section - List format */}
                  {tagsCount > 0 && (
                    <div className="mb-3">
                      <div className="text-xs text-color-secondary mb-2">Tags ({tagsCount})</div>
                      <div className="flex flex-column gap-1">
                        {bookmark.tags.map((tag, index) => {
                          const isActive = activeBookmarkId === tag.position;
                          const timestamp = tag.position.match(/\[(.*?)\]/)?.[1] || tag.position;

                          return (
                            <div
                              key={index}
                              className={`flex align-items-center gap-2 p-2 border-round transition-all ${isActive
                                ? 'bg-primary-100 border-1 border-primary-300'
                                : 'hover:surface-100'
                                }`}
                            >
                              {/* FIXED: Added event parameter */}
                              <button
                                onClick={(e) => handleDeleteTag(bookmark._id, index, e)}
                                className="p-button p-component p-button-text p-button-plain p-button-sm text-red-500 hover:text-red-700 flex-shrink-0"
                                title="Remove tag"
                                onMouseDown={(e) => e.stopPropagation()}
                              >
                                <i className="pi pi-times text-xs"></i>
                              </button>

                              {/* FIXED: Added event parameter */}
                              <button
                                onClick={(e) => handlePlayFromTag(bookmark, tag, e)}
                                className={`p-button p-component p-button-text p-button-plain p-button-sm ${isActive ? 'text-primary-800' : 'text-primary-600'
                                  }`}
                                title={`Play from ${timestamp}`}
                                onMouseDown={(e) => e.stopPropagation()}
                              >
                                <i className={`pi ${isActive ? 'pi-spin pi-spinner' : 'pi-play'} text-xs`}></i>
                              </button>

                              {/* Tag content */}
                              <div className="flex-1 min-w-0">
                                <div className="text-xs text-900">
                                  <span className="font-medium">[{tag.position}]</span>
                                  {tag.text && (
                                    <span className="text-600 ml-1">{tag.text}</span>
                                  )}
                                </div>
                                {timestamp && (
                                  <div className="text-2xs text-color-secondary mt-0.5">
                                    Timestamp: {timestamp}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Metadata Footer */}
                  <div className="flex align-items-center justify-content-between text-xs text-color-secondary pt-2">
                    <span>Created: {formatTimeAgo(bookmark.createdAt)}</span>
                    <span>Updated: {formatTimeAgo(bookmark.updatedAt)}</span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Quick Stats Footer */}
      <div className="flex align-items-center justify-content-between text-xs text-color-secondary pt-2 border-top-1 surface-border">
        <div className="flex align-items-center gap-2">
          <span className="flex align-items-center gap-1">
            <i className="pi pi-eye text-green-500"></i>
            <span>{activeCount} active</span>
          </span>
          <span className="flex align-items-center gap-1">
            <i className="pi pi-tag"></i>
            <span>{sortedBookmarks.reduce((sum, b) => sum + (b.tags?.length || 0), 0)} tags</span>
          </span>
        </div>
        <span className="text-600">Sorted by {sortOption.field} ({sortOption.direction})</span>
      </div>
    </div>
  );
}