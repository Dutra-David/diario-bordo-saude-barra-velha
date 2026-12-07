import React from 'react';
import { TextViewerModal } from './TextViewerModal';

interface PdfViewerModalProps {
  isOpen: boolean;
  blob: Blob | null;
  filename: string;
  title?: string;
  subtitle?: string;
  googleDriveFolderUrl?: string;
  destinationEmail?: string;
  whatsappNumber?: string;
  onClose: () => void;
}

export const PdfViewerModal: React.FC<PdfViewerModalProps> = (props) => {
  return <TextViewerModal {...props} title={props.title || 'Relatório Oficial em Texto'} />;
};
