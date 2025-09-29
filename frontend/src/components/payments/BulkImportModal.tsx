import React, { useState, useRef } from 'react';
import { X, Upload, FileText, Download, AlertCircle, CheckCircle, Loader } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/Button';
import { Card, CardContent } from '@/components/ui/Card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';

interface BulkImportModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  onImportComplete?: (results: ImportResults) => void;
}

// Legacy support for different prop names
interface LegacyBulkImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportComplete?: (results: ImportResults) => void;
}

type CombinedBulkImportModalProps = BulkImportModalProps | LegacyBulkImportModalProps;

interface ImportResults {
  total: number;
  successful: number;
  failed: number;
  errors: Array<{
    row: number;
    message: string;
  }>;
}

export function BulkImportModal(props: CombinedBulkImportModalProps) {
  // Handle both prop formats
  const isOpen = 'open' in props ? props.open : props.isOpen;
  const onClose = 'onOpenChange' in props ? () => props.onOpenChange(false) : props.onClose;
  const onImportComplete = props.onImportComplete;
  const onSuccess = 'onSuccess' in props ? props.onSuccess : undefined;
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [importResults, setImportResults] = useState<ImportResults | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const files = e.dataTransfer.files;
    if (files && files[0]) {
      handleFileSelect(files[0]);
    }
  };

  const handleFileSelect = (file: File) => {
    if (file.type === 'text/csv' || file.name.endsWith('.csv')) {
      setSelectedFile(file);
      setImportResults(null);
    } else {
      alert('Please select a CSV file.');
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileSelect(file);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) return;

    setIsUploading(true);
    setUploadProgress(0);

    try {
      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return prev;
          }
          return prev + 10;
        });
      }, 200);

      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 2000));

      setUploadProgress(100);

      // Mock results
      const mockResults: ImportResults = {
        total: 150,
        successful: 145,
        failed: 5,
        errors: [
          { row: 12, message: 'Invalid student ID format' },
          { row: 28, message: 'Amount must be a positive number' },
          { row: 45, message: 'Missing required field: payment_date' },
          { row: 89, message: 'Student not found in system' },
          { row: 122, message: 'Duplicate payment record' }
        ]
      };

      setImportResults(mockResults);
      onImportComplete?.(mockResults);
      onSuccess?.();

    } catch (error) {
      console.error('Upload failed:', error);
      alert('Upload failed. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  const downloadTemplate = () => {
    const csvContent = [
      'student_id,amount,payment_date,payment_method,fee_type,description',
      'STU001,500.00,2024-09-26,cash,tuition,Monthly tuition payment',
      'STU002,250.00,2024-09-26,bank_transfer,library,Library fee',
      'STU003,100.00,2024-09-26,card,transport,Bus fee'
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'payment_import_template.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const resetModal = () => {
    setSelectedFile(null);
    setIsUploading(false);
    setUploadProgress(0);
    setImportResults(null);
    setDragActive(false);
  };

  const handleClose = () => {
    resetModal();
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 border-0 shadow-2xl">
        <DialogHeader className="space-y-4 pb-6 border-b border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between">
            <DialogTitle className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Bulk Payment Import
            </DialogTitle>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClose}
              className="h-8 w-8 p-0 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <p className="text-slate-600 dark:text-slate-400">
            Import multiple payment records from a CSV file. Download the template to ensure proper formatting.
          </p>
        </DialogHeader>

        <div className="space-y-6 py-6">
          {/* Template Download */}
          <Card className="border-slate-200 dark:border-slate-700 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="h-10 w-10 rounded-lg bg-blue-100 dark:bg-blue-900/50 flex items-center justify-center">
                    <Download className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                      Download Template
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      Get the CSV template with proper column headers and sample data
                    </p>
                  </div>
                </div>
                <Button
                  onClick={downloadTemplate}
                  variant="outline"
                  className="border-blue-200 dark:border-blue-800 hover:bg-blue-50 dark:hover:bg-blue-950/50"
                >
                  <FileText className="h-4 w-4 mr-2" />
                  Download
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* File Upload */}
          <Card className="border-slate-200 dark:border-slate-700">
            <CardContent className="p-6">
              <div
                className={`border-2 border-dashed rounded-lg p-8 text-center transition-all duration-200 ${
                  dragActive
                    ? 'border-blue-400 bg-blue-50 dark:bg-blue-950/20'
                    : selectedFile
                    ? 'border-green-400 bg-green-50 dark:bg-green-950/20'
                    : 'border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500'
                }`}
                onDragEnter={handleDrag}
                onDragLeave={handleDrag}
                onDragOver={handleDrag}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv"
                  onChange={handleFileInputChange}
                  className="hidden"
                />

                <div className="space-y-4">
                  <div className={`h-16 w-16 mx-auto rounded-full flex items-center justify-center ${
                    selectedFile
                      ? 'bg-green-100 dark:bg-green-900/50'
                      : 'bg-slate-100 dark:bg-slate-800'
                  }`}>
                    {selectedFile ? (
                      <CheckCircle className="h-8 w-8 text-green-600 dark:text-green-400" />
                    ) : (
                      <Upload className="h-8 w-8 text-slate-400" />
                    )}
                  </div>

                  {selectedFile ? (
                    <div>
                      <p className="text-lg font-semibold text-green-700 dark:text-green-400">
                        File Selected
                      </p>
                      <p className="text-sm text-slate-600 dark:text-slate-400">
                        {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
                      </p>
                    </div>
                  ) : (
                    <div>
                      <p className="text-lg font-semibold text-slate-700 dark:text-slate-300">
                        Drop your CSV file here
                      </p>
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        or click to browse files
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Upload Progress */}
          {isUploading && (
            <Card className="border-slate-200 dark:border-slate-700">
              <CardContent className="p-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                      Importing Payments...
                    </h3>
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                      {uploadProgress}%
                    </span>
                  </div>
                  <Progress value={uploadProgress} className="h-2" />
                  <div className="flex items-center space-x-2 text-sm text-slate-600 dark:text-slate-400">
                    <Loader className="h-4 w-4 animate-spin" />
                    <span>Processing payment records...</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Import Results */}
          {importResults && (
            <Card className="border-slate-200 dark:border-slate-700">
              <CardContent className="p-6">
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                    Import Results
                  </h3>

                  <div className="grid grid-cols-3 gap-4">
                    <div className="text-center p-4 rounded-lg bg-slate-50 dark:bg-slate-800">
                      <div className="text-2xl font-bold text-slate-900 dark:text-slate-100">
                        {importResults.total}
                      </div>
                      <div className="text-sm text-slate-600 dark:text-slate-400">
                        Total Records
                      </div>
                    </div>
                    <div className="text-center p-4 rounded-lg bg-green-50 dark:bg-green-950/20">
                      <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                        {importResults.successful}
                      </div>
                      <div className="text-sm text-green-600 dark:text-green-400">
                        Successful
                      </div>
                    </div>
                    <div className="text-center p-4 rounded-lg bg-red-50 dark:bg-red-950/20">
                      <div className="text-2xl font-bold text-red-600 dark:text-red-400">
                        {importResults.failed}
                      </div>
                      <div className="text-sm text-red-600 dark:text-red-400">
                        Failed
                      </div>
                    </div>
                  </div>

                  {importResults.errors.length > 0 && (
                    <div className="space-y-2">
                      <h4 className="font-semibold text-slate-900 dark:text-slate-100">
                        Import Errors:
                      </h4>
                      <div className="max-h-40 overflow-y-auto space-y-2">
                        {importResults.errors.map((error, index) => (
                          <Alert key={index} variant="destructive" className="py-2">
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription className="text-sm">
                              Row {error.row}: {error.message}
                            </AlertDescription>
                          </Alert>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end space-x-4 pt-6 border-t border-slate-200 dark:border-slate-700">
            <Button
              variant="outline"
              onClick={handleClose}
              disabled={isUploading}
              className="border-slate-300 dark:border-slate-600"
            >
              {importResults ? 'Close' : 'Cancel'}
            </Button>

            {!importResults && (
              <Button
                onClick={handleUpload}
                disabled={!selectedFile || isUploading}
                className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white border-0"
              >
                {isUploading ? (
                  <>
                    <Loader className="h-4 w-4 mr-2 animate-spin" />
                    Importing...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4 mr-2" />
                    Import Payments
                  </>
                )}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}