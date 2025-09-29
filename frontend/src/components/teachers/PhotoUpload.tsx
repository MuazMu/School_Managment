import React, { useState, useRef } from 'react'
import { Camera, Upload, X, RotateCcw, Check, AlertCircle } from 'lucide-react'
import { Teacher } from '@/types/teacher'
import { Button } from '@/components/ui/Button'
import { Modal } from '@/components/ui/Modal'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/utils'
import toast from 'react-hot-toast'

interface PhotoUploadProps {
  teacher: Teacher
  isOpen: boolean
  onClose: () => void
  onUpload: (teacherId: string, file: File) => Promise<{ profileImage: string } | null>
  isLoading?: boolean
}

export const PhotoUpload: React.FC<PhotoUploadProps> = ({
  teacher,
  isOpen,
  onClose,
  onUpload,
  isLoading = false
}) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [dragActive, setDragActive] = useState(false)
  const [uploadProgress, setUploadProgress] = useState(0)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const maxFileSize = 5 * 1024 * 1024 // 5MB
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp']

  const handleFileSelect = (file: File) => {
    // Validate file type
    if (!allowedTypes.includes(file.type)) {
      toast.error('Please select a valid image file (JPEG, PNG, GIF, or WebP)')
      return
    }

    // Validate file size
    if (file.size > maxFileSize) {
      toast.error('File size must be less than 5MB')
      return
    }

    setSelectedFile(file)

    // Create preview URL
    const reader = new FileReader()
    reader.onload = (e) => {
      setPreviewUrl(e.target?.result as string)
    }
    reader.readAsDataURL(file)
  }

  const handleFileInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      handleFileSelect(file)
    }
  }

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)

    const files = e.dataTransfer.files
    if (files?.[0]) {
      handleFileSelect(files[0])
    }
  }

  const handleUpload = async () => {
    if (!selectedFile) return

    try {
      setUploadProgress(0)

      // Simulate upload progress
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval)
            return 90
          }
          return prev + 10
        })
      }, 100)

      const result = await onUpload(teacher.id, selectedFile)

      clearInterval(progressInterval)
      setUploadProgress(100)

      if (result) {
        setTimeout(() => {
          resetForm()
          onClose()
        }, 500)
      }
    } catch (error) {
      setUploadProgress(0)
      console.error('Upload error:', error)
    }
  }

  const resetForm = () => {
    setSelectedFile(null)
    setPreviewUrl(null)
    setUploadProgress(0)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  const handleCancel = () => {
    resetForm()
    onClose()
  }

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes'
    const k = 1024
    const sizes = ['Bytes', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleCancel}
      title={`Upload Photo - ${teacher.firstName} ${teacher.lastName}`}
      size="medium"
    >
      <div className="space-y-6">
        {/* Current Photo Display */}
        <div className="flex items-center justify-center">
          <div className="relative">
            <div className="w-32 h-32 rounded-full overflow-hidden border-4 border-gray-200 shadow-lg">
              {teacher.profileImage ? (
                <img
                  src={teacher.profileImage}
                  alt={`${teacher.firstName} ${teacher.lastName}`}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-r from-blue-500 to-purple-600 flex items-center justify-center text-white text-3xl font-bold">
                  {teacher.firstName.charAt(0)}{teacher.lastName.charAt(0)}
                </div>
              )}
            </div>
            <div className="absolute -bottom-2 -right-2 w-10 h-10 bg-blue-500 rounded-full flex items-center justify-center shadow-lg">
              <Camera className="w-5 h-5 text-white" />
            </div>
          </div>
        </div>

        {/* File Upload Area */}
        <div
          className={cn(
            "relative border-2 border-dashed rounded-lg p-8 text-center transition-colors",
            dragActive
              ? "border-blue-500 bg-blue-50"
              : selectedFile
              ? "border-green-500 bg-green-50"
              : "border-gray-300 bg-gray-50 hover:border-gray-400"
          )}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept={allowedTypes.join(',')}
            onChange={handleFileInputChange}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            disabled={isLoading}
          />

          {selectedFile ? (
            <div className="space-y-4">
              {previewUrl && (
                <div className="flex justify-center">
                  <img
                    src={previewUrl}
                    alt="Preview"
                    className="w-24 h-24 rounded-lg object-cover border-2 border-green-200"
                  />
                </div>
              )}
              <div className="flex items-center justify-center space-x-2 text-green-600">
                <Check className="w-5 h-5" />
                <span className="font-medium">{selectedFile.name}</span>
              </div>
              <p className="text-sm text-gray-600">
                {formatFileSize(selectedFile.size)}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={resetForm}
                className="flex items-center space-x-2"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Choose Different File</span>
              </Button>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex justify-center">
                <div className="w-16 h-16 bg-gray-200 rounded-full flex items-center justify-center">
                  <Upload className="w-8 h-8 text-gray-400" />
                </div>
              </div>
              <div>
                <p className="text-lg font-medium text-gray-900">
                  {dragActive ? 'Drop your image here' : 'Upload a profile photo'}
                </p>
                <p className="text-sm text-gray-600 mt-1">
                  Drag and drop or click to browse
                </p>
              </div>
              <div className="text-xs text-gray-500 space-y-1">
                <p>Supported formats: JPEG, PNG, GIF, WebP</p>
                <p>Maximum file size: 5MB</p>
                <p>Recommended: Square images, 400x400px or larger</p>
              </div>
            </div>
          )}
        </div>

        {/* Upload Progress */}
        {uploadProgress > 0 && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Uploading...</span>
              <span className="text-gray-900 font-medium">{uploadProgress}%</span>
            </div>
            <Progress value={uploadProgress} className="h-2" />
            {uploadProgress === 100 && (
              <div className="flex items-center justify-center space-x-2 text-green-600 text-sm">
                <Check className="w-4 h-4" />
                <span>Upload completed successfully!</span>
              </div>
            )}
          </div>
        )}

        {/* File Requirements Info */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start space-x-3">
            <AlertCircle className="w-5 h-5 text-blue-500 mt-0.5" />
            <div className="text-sm text-blue-800">
              <p className="font-medium mb-1">Photo Guidelines:</p>
              <ul className="space-y-1 text-xs">
                <li>• Use a clear, professional headshot</li>
                <li>• Ensure good lighting and focus</li>
                <li>• Face should be clearly visible</li>
                <li>• Avoid group photos or distracting backgrounds</li>
                <li>• Square aspect ratio works best</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex justify-end space-x-3 pt-4 border-t">
          <Button
            variant="outline"
            onClick={handleCancel}
            disabled={isLoading || uploadProgress > 0}
          >
            <X className="w-4 h-4 mr-2" />
            Cancel
          </Button>
          <Button
            onClick={handleUpload}
            disabled={!selectedFile || isLoading || uploadProgress > 0}
            className="bg-gradient-to-r from-blue-500 to-purple-600 text-white"
          >
            <Upload className="w-4 h-4 mr-2" />
            {uploadProgress > 0 ? 'Uploading...' : 'Upload Photo'}
          </Button>
        </div>
      </div>
    </Modal>
  )
}