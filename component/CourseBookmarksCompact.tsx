import { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import { SectionBookmark } from '@/types/course';
import { courseService } from '@/services/courseService';
import { useAuth } from '@/context/AuthContext';
import { bookmarkEventBus } from '@/utils/BookmarkEventBus';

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
      <div className="relative">
        <textarea
          ref={inputRef as React.RefObject<HTMLTextAreaElement>}
          value={editValue}
          onChange={(e) => setEditValue(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
          placeholder={placeholder}
          className="w-full p-2 border-1 surface-border border-round text-sm resize-none whitespace-pre-wrap"
          rows={4}
          style={{ minHeight: '80px' }}
        />
        <div className="flex gap-2 mt-2">
          <button
            onClick={handleSave}
            className="p-button p-component p-button-sm p-button-success"
          >
            <i className="pi pi-check mr-1"></i>
            Save
          </button>
          <button
            onClick={onCancel}
            className="p-button p-component p-button-sm p-button-outlined p-button-secondary"
          >
            <i className="pi pi-times mr-1"></i>
            Cancel
          </button>
        </div>
      </div>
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

export default function CourseBookmarksCompact({ courseId, onPlayFromBookmark, bookmarksUpdated = 0 }: CourseBookmarksProps) {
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
  const [expandedTags, setExpandedTags] = useState<Set<string>>(new Set());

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

  // const handleToggleActive = async (bookmarkId: string, currentActive: boolean) => {
  //   try {
  //     const updatedBookmark = await courseService.toggleBookmarkActive(bookmarkId, !currentActive, userId);

  //     setBookmarks(prev =>
  //       prev.map(bookmark =>
  //         bookmark._id === bookmarkId ? updatedBookmark : bookmark
  //       )
  //     );

  //     bookmarkEventBus.emit('bookmark-updated', {
  //       courseId,
  //       bookmarkId,
  //       bookmark: updatedBookmark,
  //       action: 'toggled-active'
  //     });
  //   } catch (err) {
  //     console.error('Error toggling bookmark:', err);
  //     setError('Failed to update bookmark status.');
  //   }
  // };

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

  // const handleDelete = async (bookmarkId: string) => {
  //   if (!confirm('Are you sure you want to delete this bookmark?')) {
  //     return;
  //   }

  //   try {
  //     await courseService.deleteBookmark(bookmarkId);
  //     setBookmarks(prev => prev.filter(bookmark => bookmark._id !== bookmarkId));

  //     bookmarkEventBus.emit('bookmark-deleted', {
  //       courseId,
  //       bookmarkId,
  //       action: 'deleted'
  //     });
  //   } catch (err) {
  //     console.error('Error deleting bookmark:', err);
  //     setError('Failed to delete bookmark.');
  //   }
  // };
  const handleDelete = async (bookmarkId: string) => {
    if (!confirm('Are you sure you want to delete this bookmark?')) {
      return;
    }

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

  // const handleDeleteTag = async (bookmarkId: string, tagIndex: number) => {
  //   if (!confirm('Are you sure you want to remove this tag?')) {
  //     return;
  //   }

  //   try {
  //     const bookmark = bookmarks.find(b => b._id === bookmarkId);
  //     if (!bookmark) return;

  //     const updatedTags = [...(bookmark.tags || [])];
  //     updatedTags.splice(tagIndex, 1);

  //     const updatedBookmark = await courseService.updateBookmark(bookmarkId, {
  //       tags: updatedTags,
  //       userId
  //     });

  //     setBookmarks(prev =>
  //       prev.map(b =>
  //         b._id === bookmarkId ? updatedBookmark : b
  //       )
  //     );

  //     bookmarkEventBus.emit('bookmark-updated', {
  //       courseId,
  //       bookmarkId,
  //       bookmark: updatedBookmark,
  //       action: 'tag-removed'
  //     });
  //   } catch (err) {
  //     console.error('Error deleting tag:', err);
  //     setError('Failed to delete tag.');
  //   }
  // };

  const handleDeleteTag = async (bookmarkId: string, tagIndex: number) => {
    if (!confirm('Are you sure you want to remove this tag?')) {
      return;
    }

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
  
  const handlePlayFromTag = (bookmark: SectionBookmark, tag: BookmarkTag) => {
    // Extract timestamp from the position string (e.g., "00:41" from "[00:41] - text")
    const timestamp = tag.position.match(/\[(.*?)\]/)?.[1] || tag.position;

    // Mark as active for visual feedback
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
      const event = new CustomEvent('show-toast', {
        detail: {
          severity: 'info',
          summary: 'Playing from Bookmark',
          detail: `Seeking to timestamp: ${timestamp}`
        }
      });
      window.dispatchEvent(event);
    }

    // Scroll video player into view
    setTimeout(() => {
      const videoPlayer = document.querySelector('.video-player-container');
      if (videoPlayer) {
        videoPlayer.scrollIntoView({
          behavior: 'smooth',
          block: 'start'
        });
      }
    }, 300);

    // Clear active state after 2 seconds
    setTimeout(() => {
      setActiveBookmarkId(null);
    }, 2000);
  };

  const toggleTagSection = (bookmarkId: string) => {
    setExpandedTags(prev => {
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

  const activeCount = sortedBookmarks.filter(bookmark => bookmark.isActive).length;
  const totalCount = sortedBookmarks.length;

  if (loading) {
    return (
      <div className="flex align-items-center justify-content-center min-h-10rem">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-500"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 border-round border-1 surface-border border-red-300 bg-red-50">
        <div className="text-red-800">{error}</div>
        <button
          onClick={() => window.location.reload()}
          className="p-button p-component p-button-outlined p-button-danger mt-2"
        >
          <span className="p-button-label">Retry</span>
        </button>
      </div>
    );
  }

  if (bookmarks.length === 0) {
    return (
      <div className="text-center py-8">
        <i className="pi pi-bookmark text-6xl text-color-secondary mb-4"></i>
        <p className="text-color-secondary m-0">No bookmarks yet for this course.</p>
        <p className="text-sm text-color-secondary mt-2">Bookmark videos while watching to see them here.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-column gap-4">
      {/* Header with Export and Sort Options */}
      <div className="flex align-items-center justify-content-between">
        <h4 className="font-semibold text-lg text-900 m-0">
          Course Bookmarks ({activeCount} of {totalCount})
        </h4>

        <div className="flex align-items-center gap-3">
          <button
            onClick={handleExportBookmarks}
            className="p-button p-component p-button-outlined p-button-sm flex align-items-center gap-2"
            title="Export all bookmarks as JSON"
          >
            <i className="pi pi-download"></i>
            <span>Export</span>
          </button>

          <div className="flex align-items-center gap-2">
            <button
              onClick={() => handleSortToggle('position')}
              className={`p-button p-component p-button-text p-button-plain p-button-sm flex align-items-center gap-2 ${sortOption.field === 'position' ? 'text-primary-600' : ''
                }`}
            >
              <i className={`pi ${sortOption.field === 'position'
                ? sortOption.direction === 'asc' ? 'pi-sort-amount-up' : 'pi-sort-amount-down'
                : 'pi-sort-alt'
                }`}></i>
              <span>Position</span>
            </button>

            <button
              onClick={() => handleSortToggle('updatedAt')}
              className={`p-button p-component p-button-text p-button-plain p-button-sm flex align-items-center gap-2 ${sortOption.field === 'updatedAt' ? 'text-primary-600' : ''
                }`}
            >
              <i className={`pi ${sortOption.field === 'updatedAt'
                ? sortOption.direction === 'asc' ? 'pi-sort-amount-up' : 'pi-sort-amount-down'
                : 'pi-sort-alt'
                }`}></i>
              <span>Date</span>
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-column gap-3">
        {sortedBookmarks.map((bookmark) => (
          <BookmarkCard
            key={bookmark._id}
            bookmark={bookmark}
            isEditing={editingId === bookmark._id}
            editField={editField}
            onEditStart={handleEditStart}
            onEditSave={handleEditSave}
            onEditCancel={handleEditCancel}
            onToggleActive={handleToggleActive}
            onDelete={handleDelete}
            onDeleteTag={handleDeleteTag}
            onPlayFromTag={(tag) => handlePlayFromTag(bookmark, tag)}
            formatDate={formatDate}
            activeBookmarkId={activeBookmarkId}
            expandedTags={expandedTags}
            onToggleTagSection={toggleTagSection}
          />
        ))}
      </div>
    </div>
  );
}

interface BookmarkCardProps {
  bookmark: SectionBookmark;
  isEditing: boolean;
  editField: 'title' | 'notes' | null;
  onEditStart: (bookmarkId: string, field: 'title' | 'notes') => void;
  onEditSave: (bookmarkId: string, field: 'title' | 'notes', value: string) => void;
  onEditCancel: () => void;
  onToggleActive: (bookmarkId: string, currentActive: boolean) => void;
  onDelete: (bookmarkId: string) => void;
  onDeleteTag: (bookmarkId: string, tagIndex: number) => void;
  onPlayFromTag: (tag: BookmarkTag) => void;
  formatDate: (date: string | { $date: string }) => string;
  activeBookmarkId: string | null;
  expandedTags: Set<string>;
  onToggleTagSection: (bookmarkId: string) => void;
}

const BookmarkCard = ({
  bookmark,
  isEditing,
  editField,
  onEditStart,
  onEditSave,
  onEditCancel,
  onToggleActive,
  onDelete,
  onDeleteTag,
  onPlayFromTag,
  formatDate,
  activeBookmarkId,
  expandedTags,
  onToggleTagSection
}: BookmarkCardProps) => {
  const isTagsExpanded = expandedTags.has(bookmark._id);
  const tagsCount = bookmark.tags?.length || 0;

  return (
    <div className={`border-round border-1 surface-border p-4 transition-all transition-duration-200 ${bookmark.isActive ? 'bg-white' : 'bg-gray-50 opacity-60'
      }`}>
      {/* Header */}
      <div className="flex align-items-center justify-content-between mb-3">
        <div className="flex align-items-center gap-3 flex-1">
          <i
            className={`pi pi-bookmark text-xl ${bookmark.isActive ? 'text-yellow-500' : 'text-color-secondary'
              }`}
            title={bookmark.isActive ? 'Active bookmark' : 'Inactive bookmark'}
          ></i>

          <div className="flex-1">
            {isEditing && editField === 'title' ? (
              <InlineEditField
                value={bookmark.title}
                onSave={(value) => onEditSave(bookmark._id, 'title', value)}
                onCancel={onEditCancel}
                placeholder="Enter bookmark title..."
              />
            ) : (
              <div className="flex align-items-center gap-3 flex-wrap">
                <div
                  className="font-semibold text-900 cursor-pointer hover:text-primary-600 transition-colors"
                  onClick={() => onEditStart(bookmark._id, 'title')}
                  title="Click to edit title"
                >
                  {bookmark.title}
                </div>

                <div className="flex align-items-center gap-1 text-xs text-color-secondary">
                  <i className="pi pi-calendar text-xs"></i>
                  <span>{formatDate(bookmark.createdAt)}</span>
                  <span className="mx-1">•</span>
                  <span>Last Update: {formatDate(bookmark.updatedAt)}</span>
                </div>

                <i
                  className="pi pi-pencil text-xs text-color-secondary cursor-pointer hover:text-primary-600"
                  onClick={() => onEditStart(bookmark._id, 'title')}
                  title="Edit title"
                ></i>
              </div>
            )}
          </div>
        </div>

        <div className="flex align-items-center gap-1">
          <button
            onClick={() => onToggleActive(bookmark._id, bookmark.isActive)}
            className={`p-button p-component p-button-text p-button-plain p-button-sm ${bookmark.isActive ? 'text-green-500' : 'text-color-secondary'
              }`}
            title={bookmark.isActive ? 'Disable bookmark' : 'Enable bookmark'}
          >
            <i className={`pi ${bookmark.isActive ? 'pi-eye' : 'pi-eye-slash'}`}></i>
          </button>

          <button
            onClick={() => onDelete(bookmark._id)}
            className="p-button p-component p-button-text p-button-plain p-button-sm text-red-500 hover:text-red-700"
            title="Delete bookmark"
          >
            <i className="pi pi-trash"></i>
          </button>
        </div>
      </div>

      <div className="mb-3">
        <div className="text-sm text-color-secondary mb-1">Notes</div>
        {isEditing && editField === 'notes' ? (
          <InlineEditField
            value={bookmark.notes || ''}
            onSave={(value) => onEditSave(bookmark._id, 'notes', value)}
            onCancel={onEditCancel}
            placeholder="Add your notes..."
            multiline={true}
          />
        ) : (
          <div
            className={`text-900 cursor-pointer hover:text-primary-600 transition-colors p-2 border-round hover:surface-100 whitespace-pre-wrap min-h-8 ${!bookmark.notes ? 'text-color-secondary italic' : ''
              }`}
            onClick={() => onEditStart(bookmark._id, 'notes')}
            title="Click to edit notes"
            style={{ lineHeight: '1.5' }}
          >
            {bookmark.notes ? (
              bookmark.notes.split('\n').map((line, index) => (
                <div key={index}>
                  {line}
                  {index < bookmark.notes.split('\n').length - 1 && <br />}
                </div>
              ))
            ) : (
              'No notes added...'
            )}
            <i className="pi pi-pencil ml-2 text-xs text-color-secondary"></i>
          </div>
        )}
      </div>

      {tagsCount > 0 && (
        <div className="mt-3">
          <div
            className="flex align-items-center justify-content-between mb-2 cursor-pointer hover:surface-100 p-2 border-round transition-colors"
            onClick={() => onToggleTagSection(bookmark._id)}
          >
            <div className="text-sm text-color-secondary flex align-items-center gap-2">
              <i className={`pi pi-chevron-${isTagsExpanded ? 'down' : 'right'} text-xs`}></i>
              <span>Tags ({tagsCount})</span>
            </div>
            <div className="text-xs text-color-secondary">
              {isTagsExpanded ? 'Click to collapse' : 'Click to expand'}
            </div>
          </div>

          {isTagsExpanded && (
            <div className="flex flex-column gap-2 ml-4">
              {bookmark.tags.map((tag, index) => {
                const isActive = activeBookmarkId === tag.position;
                return (
                  <div
                    key={index}
                    className={`flex align-items-start gap-3 p-2 border-round transition-all transition-duration-150 ${isActive
                      ? 'bg-primary-100 border-1 border-primary-300 shadow-sm'
                      : 'hover:surface-100'
                      }`}
                  >
                    <div className="flex-shrink-0 mt-1">
                      <button
                        onClick={() => onPlayFromTag(tag)}
                        className={`p-button p-component p-button-rounded p-button-text p-button-plain w-8 h-8 flex align-items-center justify-content-center ${isActive
                          ? 'text-primary-800 bg-primary-200 animate-pulse'
                          : 'text-primary-600 hover:text-primary-800 hover:bg-primary-100'
                          }`}
                        title={`Play from ${tag.position}`}
                        style={{ padding: 0 }}
                      >
                        <i className={`pi ${isActive ? 'pi-spin pi-spinner' : 'pi-play'} text-sm`}></i>
                      </button>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className={`text-sm whitespace-pre-wrap ${isActive ? 'text-primary-800 font-medium' : 'text-900'
                        }`}>
                        <span className="font-medium text-primary-700">[{tag.position}]</span>
                        {tag.text ? ` - ${tag.text}` : ''}
                      </div>
                    </div>

                    <button
                      onClick={() => onDeleteTag(bookmark._id, index)}
                      className="p-button p-component p-button-text p-button-plain p-button-sm text-red-500 hover:text-red-700 flex-shrink-0 mt-1"
                      title="Remove tag"
                    >
                      <i className="pi pi-times text-xs"></i>
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};