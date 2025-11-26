import { useEffect, useState, useRef } from 'react';
import { CourseSectionAssets } from '@/types/course';
import { courseService } from '@/services/courseService';

interface CourseResourcesProps {
  courseId: string;
}

interface DocumentViewerProps {
  content: string;
  title: string;
  filetype: string;
  filename: string;
  onClose: () => void;
  alignWithElement?: HTMLElement | null;
}

// Document Viewer Component for internal panel
const DocumentViewer = ({ content, title, filetype, filename, onClose, alignWithElement }: DocumentViewerProps) => {
  const viewerRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ top: 0, height: '100%' });
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const updatePosition = () => {
      if (alignWithElement && viewerRef.current) {
        const resourcesContainer = alignWithElement.closest('.resources-container');
        if (resourcesContainer) {
          const containerRect = resourcesContainer.getBoundingClientRect();
          const elementRect = alignWithElement.getBoundingClientRect();
          
          // Calculate position relative to the resources container
          const top = elementRect.top - containerRect.top;
          const height = containerRect.height - top; // Calculate remaining height from top
          
          setPosition({ 
            top: Math.max(0, top), 
            height: `${Math.max(200, height)}px` // Minimum height of 200px
          });
        }
      } else {
        // Default to full height if no alignment element
        setPosition({ top: 0, height: '100%' });
      }
    };

    updatePosition();
    
    // Update on resize and scroll
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition);
    
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition);
    };
  }, [alignWithElement]);

  const handleCopyContent = async () => {
    try {
      let textToCopy = content;
      
      // For HTML content, extract plain text
      if (filetype === 'html') {
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = content;
        textToCopy = tempDiv.textContent || tempDiv.innerText || '';
      }
      
      // For URLs, copy the URL
      if (filetype === 'url') {
        const urlMatch = content?.match(/http[s]?:\/\/[^\s]+/);
        textToCopy = urlMatch ? urlMatch[0] : content;
      }
      
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
      
      // Reset copied state after 2 seconds
      setTimeout(() => {
        setCopied(false);
      }, 2000);
    } catch (err) {
      console.error('Failed to copy content:', err);
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = content;
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch (fallbackErr) {
        console.error('Fallback copy failed:', fallbackErr);
      }
      document.body.removeChild(textArea);
    }
  };

  const handleOpenInNewWindow = () => {
    if (filetype === 'html') {
      // For HTML content, open in new window with proper styling
      const newWindow = window.open('', '_blank');
      if (newWindow) {
        newWindow.document.write(`
          <!DOCTYPE html>
          <html>
            <head>
              <title>${title}</title>
              <style>
                body { 
                  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; 
                  line-height: 1.6; 
                  margin: 20px; 
                  max-width: 1200px; 
                  margin: 0 auto; 
                  padding: 20px;
                  color: #333;
                }
                img { max-width: 100%; height: auto; }
                table { border-collapse: collapse; width: 100%; }
                th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
                th { background-color: #f5f5f5; }
                code { background: #f4f4f4; padding: 2px 4px; border-radius: 3px; }
                pre { background: #f4f4f4; padding: 10px; border-radius: 5px; overflow-x: auto; }
                blockquote { border-left: 4px solid #ddd; margin: 0; padding-left: 16px; color: #666; }
              </style>
            </head>
            <body>
              ${content}
            </body>
          </html>
        `);
        newWindow.document.close();
      }
    } else if (filetype === 'url') {
      // For URLs, open the URL directly
      const urlMatch = content?.match(/http[s]?:\/\/[^\s]+/);
      const url = urlMatch ? urlMatch[0] : content;
      window.open(url, '_blank');
    }
  };

  const renderContent = () => {
    if (filetype === 'html') {
      return (
        <div 
          className="prose max-w-none p-4 h-full overflow-auto"
          dangerouslySetInnerHTML={{ __html: content }}
        />
      );
    } else if (filetype === 'url') {
      const urlMatch = content?.match(/http[s]?:\/\/[^\s]+/);
      const url = urlMatch ? urlMatch[0] : content;
      return (
        <div className="h-full w-full">
          <iframe 
            src={url}
            className="w-full h-full border-0"
            title={title}
          />
        </div>
      );
    } else {
      return (
        <div className="flex align-items-center justify-content-center h-full">
          <div className="text-center">
            <i className="pi pi-file text-6xl text-color-secondary mb-4"></i>
            <p className="text-color-secondary">Preview not available for this file type.</p>
            <p className="text-sm text-color-secondary">File: {filename}</p>
          </div>
        </div>
      );
    }
  };

  return (
    <div 
      ref={viewerRef}
      className="absolute right-0 w-96 bg-white shadow-2xl z-10 border-l-1 surface-border flex flex-column document-viewer"
      style={{ 
        top: `${position.top}px`, 
        height: position.height,
        maxHeight: position.height
      }}
    >
      {/* Header - Fixed at top of DocumentViewer */}
      <div className="flex-shrink-0 flex align-items-center justify-content-between p-4 border-bottom-1 surface-border bg-white">
        <div className="flex align-items-center flex-1 min-w-0 pr-2">
          <i className="pi pi-file mr-2 text-color-secondary flex-shrink-0"></i>
          <h3 className="text-lg font-semibold m-0 text-900 truncate" title={title}>
            {title}
          </h3>
        </div>
        
        <div className="flex align-items-center gap-1 flex-shrink-0">
          {/* Open in New Window Button */}
          <button
            onClick={handleOpenInNewWindow}
            className="p-button p-component p-button-text p-button-plain flex-shrink-0 text-color-secondary hover:text-primary-600 transition-colors transition-duration-200"
            title="Open in new window"
            disabled={filetype !== 'html' && filetype !== 'url'}
          >
            <i className="pi pi-external-link text-sm"></i>
          </button>
          
          {/* Copy Button */}
          <button
            onClick={handleCopyContent}
            className={`p-button p-component p-button-text p-button-plain flex-shrink-0 transition-colors transition-duration-200 ${
              copied ? 'text-green-500' : 'text-color-secondary hover:text-primary-600'
            }`}
            title={copied ? 'Copied!' : 'Copy content to clipboard'}
            disabled={(filetype !== 'html' && filetype !== 'url') || copied}
          >
            <i className={`pi ${copied ? 'pi-check' : 'pi-copy'} text-sm`}></i>
          </button>
          
          {/* Close Button */}
          <button
            onClick={onClose}
            className="p-button p-component p-button-text p-button-plain flex-shrink-0 text-color-secondary hover:text-primary-600 transition-colors transition-duration-200"
            title="Close viewer"
          >
            <i className="pi pi-times"></i>
          </button>
        </div>
      </div>
      
      {/* Content Area - Scrollable independently */}
      <div className="flex-1 overflow-hidden border-round-bottom">
        {renderContent()}
      </div>
    </div>
  );
};

export default function CourseResources({ courseId , course}: CourseResourcesProps) {
  const [sectionAssets, setSectionAssets] = useState<CourseSectionAssets[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeDocument, setActiveDocument] = useState<{
    content: string;
    title: string;
    filetype: string;
    filename: string;
    alignElement: HTMLElement | null;
    documentId: string;
  } | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  //const courseImgBaseURL = `http://localhost:4000/api/video`; // Pick from .env
  const courseImgBaseURL = `http://192.168.1.8:4000/api/video`; // Pick from .env

  useEffect(() => {
    //console.log(course);
    const loadResourcesData = async () => {
      try {
        setLoading(true);
        setError(null);
        const assetsData = await courseService.getCourseSectionAssets(courseId);
        
        const sortedAssets = assetsData.sort((a, b) => {
          const getSectionNumber = (sectionFolder: string): number => {
            const match = sectionFolder.match(/^(\d+)/);
            return match ? parseInt(match[1]) : 0;
          };
          
          const aNum = getSectionNumber(a.sectionFolder);
          const bNum = getSectionNumber(b.sectionFolder);
          return aNum - bNum;
        });
        
        setSectionAssets(sortedAssets);
      } catch (err) {
        console.error('Error loading course resources:', err);
        setError('Failed to load course resources.');
      } finally {
        setLoading(false);
      }
    };

    loadResourcesData();
  }, [courseId]);

  const getSectionNumber = (sectionFolder: string): string => {
    const match = sectionFolder.match(/^(\d+)/);
    return match ? match[1] : '0';
  };

  const getSectionTitle = (sectionFolder: string): string => {
    return sectionFolder.replace(/^\d+\.\s*/, '');
  };

  const getFileInfo = (filename: string, filetype: string) => {
    const lowerFilename = filename.toLowerCase();
    
    let actualFiletype = filetype;
    if (!actualFiletype) {
      if (lowerFilename.endsWith('.pdf')) actualFiletype = 'pdf';
      else if (lowerFilename.endsWith('.html') || lowerFilename.endsWith('.htm')) actualFiletype = 'html';
      else if (lowerFilename.endsWith('.url')) actualFiletype = 'url';
      else if (lowerFilename.match(/\.(png|jpg|jpeg|gif|bmp|svg|webp)$/)) actualFiletype = 'image';
      else if (lowerFilename.match(/\.(mp4|avi|mov|wmv|flv|webm)$/)) actualFiletype = 'video';
      else if (lowerFilename.match(/\.(mp3|wav|ogg|flac)$/)) actualFiletype = 'audio';
      else if (lowerFilename.match(/\.(zip|rar|7z|tar|gz)$/)) actualFiletype = 'archive';
      else actualFiletype = 'file';
    }

    let icon = 'pi pi-file';
    let iconColor = 'text-color-secondary';
    
    switch (actualFiletype) {
      case 'pdf':
        icon = 'pi pi-file-pdf';
        iconColor = 'text-red-500';
        break;
      case 'html':
        icon = 'pi pi-code';
        iconColor = 'text-orange-500';
        break;
      case 'url':
        icon = 'pi pi-external-link';
        iconColor = 'text-blue-500';
        break;
      case 'image':
        icon = 'pi pi-image';
        iconColor = 'text-green-500';
        break;
      case 'video':
        icon = 'pi pi-video';
        iconColor = 'text-purple-500';
        break;
      case 'audio':
        icon = 'pi pi-volume-up';
        iconColor = 'text-blue-500';
        break;
      case 'archive':
        icon = 'pi pi-folder';
        iconColor = 'text-orange-500';
        break;
      default:
        icon = 'pi pi-file';
        iconColor = 'text-color-secondary';
    }

    return { type: actualFiletype, icon, iconColor };
  };

  const getDocumentId = (sectionIndex: number, docType: 'doc' | 'pdf' | 'asset', docIndex: number): string => {
    return `${sectionIndex}-${docType}-${docIndex}`;
  };

  const handleFileClick = (
    filename: string, 
    filetype: string, 
    content?: string, 
    title?: string, 
    event?: React.MouseEvent,
    documentId?: string,
    section?:any
  ) => {
    const fileInfo = getFileInfo(filename, filetype);
    
    if ((fileInfo.type === 'html' || fileInfo.type === 'url') && content) {
      setActiveDocument({
        content,
        title: title || filename,
        filetype: fileInfo.type,
        filename,
        alignElement: event?.currentTarget as HTMLElement,
        documentId: documentId || filename
      });
    } else {
      //const fileUrl = `/api/courses/${courseId}/files/${encodeURIComponent(filename)}`;
      //const fileUrl = `/api/courses/${courseId}/files/${encodeURIComponent(filename)}`;
      
      console.log('File Name' +filename)
      //console.log(`${courseImgBaseURL}/${course}`);
      //console.log(sectionFolder);
      
      //console.log(section.sectionFolder);
      //console.log(course);

      const fileUrl = `${courseImgBaseURL}/${course.folderName}/${section.sectionFolder}/${encodeURIComponent(filename)}`;
      console.log("here");
      window.open(fileUrl, '_blank');
    }
  };

  const closeDocument = () => {
    setActiveDocument(null);
  };

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && activeDocument) {
        closeDocument();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [activeDocument]);

  // Enhanced scroll handling to keep DocumentViewer aligned
  useEffect(() => {
    const handleScroll = () => {
      if (activeDocument && activeDocument.alignElement) {
        // Force update of the DocumentViewer position
        setActiveDocument(prev => {
          if (!prev) return null;
          return {
            ...prev,
            // Create a new object to trigger re-render
            alignElement: prev.alignElement
          };
        });
      }
    };

    const container = containerRef.current;
    if (container) {
      container.addEventListener('scroll', handleScroll);
    }
    window.addEventListener('scroll', handleScroll);
    window.addEventListener('resize', handleScroll);

    return () => {
      if (container) {
        container.removeEventListener('scroll', handleScroll);
      }
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, [activeDocument]);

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
      </div>
    );
  }

  if (sectionAssets.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-color-secondary m-0">No additional resources available for this course.</p>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative w-full min-h-96 resources-container">
      {/* Main Resources Content */}
      <div className={`transition-all transition-duration-300 ${activeDocument ? 'mr-96' : ''}`}>
        <div className="flex flex-column gap-4">
          {sectionAssets.map((section, sectionIndex) => (
            <div key={section._id.$oid} className="border-round border-1 surface-border p-4 hover:surface-hover transition-colors">
              <div className="flex align-items-center mb-3">
                <span className="bg-primary-500 text-white border-circle w-2rem h-2rem flex align-items-center justify-content-center font-semibold mr-3">
                  {getSectionNumber(section.sectionFolder)}
                </span>
                <h4 className="font-semibold text-lg text-900 m-0">
                  {getSectionTitle(section.sectionFolder)}
                </h4>
              </div>
              
              {section.sectionDocs.length > 0 && (
                <div className="mb-3">
                  <h5 className="font-medium text-700 mb-2">Documents</h5>
                  <div className="flex flex-column gap-1">
                    {section.sectionDocs.map((doc, docIndex) => {
                      const fileInfo = getFileInfo(doc.filename, doc.filetype);
                      const documentId = getDocumentId(sectionIndex, 'doc', docIndex);
                      const isActive = activeDocument?.documentId === documentId;
                      //console.log("Idexx" + sectionIndex);
                      return (
                        <div 
                          key={docIndex} 
                          className={`flex align-items-center text-sm cursor-pointer p-2 border-round transition-all transition-duration-150 document-item ${
                            isActive 
                              ? 'bg-primary-100 text-primary-700 border-1 border-primary-300 shadow-sm' 
                              : 'text-color-secondary hover:surface-200 border-1 border-transparent'
                          }`}
                          onClick={(e) => handleFileClick(doc.filename, doc.filetype, doc.content, doc.title, e, documentId)}
                          title={`Click to view ${doc.title} (${fileInfo.type.toUpperCase()})`}
                        >
                          <i className={`${fileInfo.icon} mr-2 ${isActive ? 'text-primary-600' : fileInfo.iconColor}`}></i>
                          <span className="flex-1 font-medium">{doc.title}</span>
                          <i className={`pi pi-eye ml-2 text-xs ${isActive ? 'text-primary-600' : 'text-color-secondary'}`}></i>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {section.sectionPDF.length > 0 && (
                <div className="mb-3">
                  <h5 className="font-medium text-700 mb-2">PDFs</h5>
                  <div className="flex flex-column gap-1">
                    {section.sectionPDF.map((pdf, pdfIndex) => {
                      const fileInfo = getFileInfo(pdf.filename, 'pdf');
                      const documentId = getDocumentId(sectionIndex, 'pdf', pdfIndex);
                      const isActive = activeDocument?.documentId === documentId;
                      
                      return (
                        <div 
                          key={pdfIndex} 
                          className={`flex align-items-center text-sm cursor-pointer p-2 border-round transition-all transition-duration-150 document-item ${
                            isActive 
                              ? 'bg-primary-100 text-primary-700 border-1 border-primary-300 shadow-sm' 
                              : 'text-color-secondary hover:surface-200 border-1 border-transparent'
                          }`}
                          onClick={(e) => handleFileClick(pdf.filename, 'pdf', undefined, pdf.title, e, documentId, section)}
                          title={`Click to open ${pdf.title}`}
                        >
                          <i className={`${fileInfo.icon} mr-2 ${isActive ? 'text-primary-600' : fileInfo.iconColor}`}></i>
                          <span className="flex-1 font-medium">{pdf.title}</span>
                          <i className={`pi pi-external-link ml-2 text-xs ${isActive ? 'text-primary-600' : 'text-color-secondary'}`}></i>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {section.sectionAssets.length > 0 && (
                <div>
                  <h5 className="font-medium text-700 mb-2">Assets</h5>
                  <div className="flex flex-column gap-1">
                    {section.sectionAssets.map((asset, assetIndex) => {
                      const fileInfo = getFileInfo(asset.filename, asset.filetype);
                      const documentId = getDocumentId(sectionIndex, 'asset', assetIndex);
                      const isActive = activeDocument?.documentId === documentId;
                      
                      return (
                        <div 
                          key={assetIndex} 
                          className={`flex align-items-center text-sm cursor-pointer p-2 border-round transition-all transition-duration-150 document-item ${
                            isActive 
                              ? 'bg-primary-100 text-primary-700 border-1 border-primary-300 shadow-sm' 
                              : 'text-color-secondary hover:surface-200 border-1 border-transparent'
                          }`}
                          onClick={(e) => handleFileClick(asset.filename, asset.filetype, undefined, undefined, e, documentId, section)}
                          title={`Click to open ${asset.filename} (${fileInfo.type.toUpperCase()})`}
                        >
                          <i className={`${fileInfo.icon} mr-2 ${isActive ? 'text-primary-600' : fileInfo.iconColor}`}></i>
                          <span className="flex-1 font-medium">{asset.filename}</span>
                          <i className={`pi pi-external-link ml-2 text-xs ${isActive ? 'text-primary-600' : 'text-color-secondary'}`}></i>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Internal Document Viewer */}
      {activeDocument && (
        <DocumentViewer
          content={activeDocument.content}
          title={activeDocument.title}
          filetype={activeDocument.filetype}
          filename={activeDocument.filename}
          onClose={closeDocument}
          alignWithElement={activeDocument.alignElement}
        />
      )}
    </div>
  );
}