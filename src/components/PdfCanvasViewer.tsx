import React, { useEffect, useRef, useState } from 'react';
import * as pdfjs from 'pdfjs-dist';

// Configura o worker do PDF.js via CDN para evitar problemas de bundling no Vite/Electron
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

interface PdfCanvasViewerProps {
  blob: Blob;
  onLoadingChange?: (isLoading: boolean) => void;
}

export const PdfCanvasViewer: React.FC<PdfCanvasViewerProps> = ({ blob, onLoadingChange }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [numPages, setNumPages] = useState(0);
  const [scale, setScale] = useState(1.0);

  useEffect(() => {
    let isMounted = true;
    renderPdf();

    async function renderPdf() {
      try {
        onLoadingChange?.(true);
        const arrayBuffer = await blob.arrayBuffer();
        const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
        const pdf = await loadingTask.promise;
        
        setNumPages(pdf.numPages);

        // Renderiza todas as páginas em sequência para permitir scroll natural
        for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {
          if (!isMounted) break;
          
          const page = await pdf.getPage(pageNum);
          const viewport = page.getViewport({ scale });
          
          const canvas = document.createElement('canvas');
          const context = canvas.getContext('2d');
          
          if (!context) continue;

          canvas.height = viewport.height;
          canvas.width = viewport.width;
          canvas.className = 'mb-4 shadow-md border border-slate-200 mx-auto';

          await page.render({
            canvasContext: context,
            viewport: viewport,
            canvas: canvas,
          }).promise;

          if (containerRef.current) {
            containerRef.current.appendChild(canvas);
          }
        }
      } catch (error) {
        console.error('Erro ao renderizar PDF via Canvas:', error);
      } finally {
        if (isMounted) onLoadingChange?.(false);
      }
    }

    return () => {
      isMounted = false;
      if (containerRef.current) containerRef.current.innerHTML = '';
    };
  }, [blob, scale]);

  return (
    <div 
      ref={containerRef} 
      className="w-full h-full overflow-y-auto p-4 bg-slate-100 flex flex-col items-center"
      style={{ WebkitOverflowScrolling: 'touch' }}
    />
  );
};