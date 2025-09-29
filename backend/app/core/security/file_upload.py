"""
File Upload Security Module
Implements secure file upload with validation, scanning, and sanitization
"""
import os
import hashlib
import mimetypes
import shutil
import aiofiles
from pathlib import Path
from typing import Optional, Tuple, List
from fastapi import UploadFile, HTTPException, status
import magic
from PIL import Image
import io
import uuid
from datetime import datetime
import logging
from ..config import settings


logger = logging.getLogger(__name__)


class FileUploadSecurity:
    """
    Secure file upload handler with comprehensive validation
    """

    def __init__(self):
        self.max_file_size = settings.MAX_FILE_SIZE
        self.allowed_extensions = settings.ALLOWED_FILE_EXTENSIONS
        self.allowed_types = settings.ALLOWED_FILE_TYPES
        self.upload_path = settings.UPLOAD_PATH
        self.secure_upload_path = settings.SECURE_UPLOAD_PATH

        # Create upload directories if they don't exist
        self.upload_path.mkdir(parents=True, exist_ok=True)
        self.secure_upload_path.mkdir(parents=True, exist_ok=True)

        # Set restrictive permissions on upload directories
        if os.name != 'nt':  # Unix-like systems
            os.chmod(self.upload_path, 0o755)
            os.chmod(self.secure_upload_path, 0o700)

    async def validate_file(self, file: UploadFile) -> Tuple[bool, str]:
        """
        Comprehensive file validation
        """
        # Check if file exists
        if not file:
            return False, "No file provided"

        # Validate filename
        filename = self.sanitize_filename(file.filename)
        if not filename:
            return False, "Invalid filename"

        # Check file extension
        ext = Path(filename).suffix.lower()
        if ext[1:] not in self.allowed_extensions:  # Remove the dot
            return False, f"File type {ext} is not allowed"

        # Check declared content type
        if file.content_type not in self.allowed_types:
            return False, f"Content type {file.content_type} is not allowed"

        # Read file content for validation
        content = await file.read()
        await file.seek(0)  # Reset file pointer

        # Check file size
        if len(content) > self.max_file_size:
            return False, f"File size exceeds maximum of {self.max_file_size / 1024 / 1024:.1f}MB"

        if len(content) == 0:
            return False, "File is empty"

        # Verify actual file type using magic bytes
        actual_type = magic.from_buffer(content, mime=True)
        if actual_type not in self.allowed_types:
            logger.warning(f"File type mismatch: declared {file.content_type}, actual {actual_type}")
            return False, "File type verification failed"

        # Additional validation for images
        if actual_type.startswith("image/"):
            is_valid, message = self._validate_image(content)
            if not is_valid:
                return False, message

        # Check for malicious content
        if self._contains_malicious_content(content):
            return False, "File contains potentially malicious content"

        return True, "File is valid"

    def sanitize_filename(self, filename: str) -> str:
        """
        Sanitize filename to prevent path traversal and other attacks
        """
        if not filename:
            return ""

        # Remove path components
        filename = Path(filename).name

        # Remove dangerous characters
        dangerous_chars = ['..', '/', '\\', '\x00', '%', '<', '>', ':', '"', '|', '?', '*']
        for char in dangerous_chars:
            filename = filename.replace(char, '')

        # Limit filename length
        max_length = 255
        if len(filename) > max_length:
            ext = Path(filename).suffix
            base = Path(filename).stem[:max_length - len(ext)]
            filename = base + ext

        # Ensure filename is not empty after sanitization
        if not filename or filename == '.':
            filename = f"file_{uuid.uuid4().hex[:8]}"

        return filename

    def _validate_image(self, content: bytes) -> Tuple[bool, str]:
        """
        Additional validation for image files
        """
        try:
            # Try to open image
            img = Image.open(io.BytesIO(content))

            # Check image dimensions
            max_width = 10000
            max_height = 10000
            if img.width > max_width or img.height > max_height:
                return False, f"Image dimensions exceed maximum of {max_width}x{max_height}"

            # Check for suspicious EXIF data
            exif = img.getexif()
            if exif:
                # Check for embedded scripts in EXIF
                for tag, value in exif.items():
                    if isinstance(value, str):
                        if any(pattern in value.lower() for pattern in ['<script', 'javascript:', 'eval(']):
                            return False, "Image contains suspicious EXIF data"

            # Verify image format
            if img.format.lower() not in ['jpeg', 'jpg', 'png', 'gif', 'webp']:
                return False, f"Image format {img.format} is not allowed"

            return True, "Image is valid"

        except Exception as e:
            logger.error(f"Image validation error: {str(e)}")
            return False, "Invalid image file"

    def _contains_malicious_content(self, content: bytes) -> bool:
        """
        Check for malicious content patterns
        """
        # Convert bytes to string for pattern matching
        try:
            text_content = content.decode('utf-8', errors='ignore').lower()
        except:
            return False  # Binary file, skip text checks

        # Check for malicious patterns
        malicious_patterns = [
            b'<%',  # ASP tags
            b'<?php',  # PHP tags
            b'<script',  # JavaScript
            b'javascript:',  # JavaScript protocol
            b'on\\w+\\s*=',  # Event handlers
            b'eval\\(',  # Eval function
            b'expression\\(',  # CSS expression
            b'vbscript:',  # VBScript protocol
            b'file://',  # File protocol
            b'data:text/html',  # Data URL with HTML
        ]

        for pattern in malicious_patterns:
            if pattern in content[:10000]:  # Check first 10KB
                logger.warning(f"Malicious pattern detected: {pattern}")
                return True

        # Check for executable file signatures
        executable_signatures = [
            b'\\x4D\\x5A',  # PE/COFF (Windows EXE, DLL)
            b'\\x7F\\x45\\x4C\\x46',  # ELF (Linux executable)
            b'\\xCA\\xFE\\xBA\\xBE',  # Mach-O (macOS executable)
            b'\\xFE\\xED\\xFA',  # Mach-O (alternative)
            b'#!/bin/',  # Shell script shebang
            b'#!/usr/bin/',  # Shell script shebang
        ]

        for signature in executable_signatures:
            if content.startswith(signature):
                logger.warning(f"Executable file signature detected")
                return True

        return False

    async def save_file(
        self,
        file: UploadFile,
        user_id: str,
        category: str = "general"
    ) -> Tuple[str, str]:
        """
        Save uploaded file securely
        """
        # Validate file first
        is_valid, message = await self.validate_file(file)
        if not is_valid:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=message
            )

        # Generate secure filename
        original_filename = self.sanitize_filename(file.filename)
        ext = Path(original_filename).suffix
        secure_filename = f"{user_id}_{uuid.uuid4().hex}{ext}"

        # Create user directory
        user_dir = self.secure_upload_path / user_id / category
        user_dir.mkdir(parents=True, exist_ok=True)

        # Full file path
        file_path = user_dir / secure_filename

        # Save file
        try:
            content = await file.read()

            # Calculate file hash for integrity
            file_hash = hashlib.sha256(content).hexdigest()

            # Save file asynchronously
            async with aiofiles.open(file_path, 'wb') as f:
                await f.write(content)

            # Set restrictive file permissions
            if os.name != 'nt':  # Unix-like systems
                os.chmod(file_path, 0o644)

            # Log file upload
            logger.info(f"File uploaded: {secure_filename} by user {user_id}, hash: {file_hash}")

            return str(file_path), file_hash

        except Exception as e:
            logger.error(f"File save error: {str(e)}")
            # Clean up if save failed
            if file_path.exists():
                file_path.unlink()
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to save file"
            )

    async def delete_file(self, file_path: str, user_id: str) -> bool:
        """
        Securely delete a file
        """
        try:
            path = Path(file_path)

            # Validate path is within allowed directory
            if not str(path).startswith(str(self.secure_upload_path)):
                logger.warning(f"Attempt to delete file outside upload directory: {file_path}")
                return False

            # Verify file belongs to user
            if user_id not in str(path):
                logger.warning(f"User {user_id} attempted to delete file they don't own: {file_path}")
                return False

            # Delete file
            if path.exists():
                path.unlink()
                logger.info(f"File deleted: {file_path} by user {user_id}")
                return True

            return False

        except Exception as e:
            logger.error(f"File deletion error: {str(e)}")
            return False

    async def scan_file(self, file_path: str) -> Tuple[bool, str]:
        """
        Scan file for viruses (integrate with antivirus API)
        """
        # This is a placeholder for virus scanning
        # In production, integrate with ClamAV or similar
        try:
            # Example: Check file hash against known malware database
            with open(file_path, 'rb') as f:
                content = f.read()
                file_hash = hashlib.md5(content).hexdigest()

            # Check against known malware hashes (simplified example)
            known_malware_hashes = []  # Would be loaded from database
            if file_hash in known_malware_hashes:
                return False, "File identified as malware"

            return True, "File scan passed"

        except Exception as e:
            logger.error(f"File scan error: {str(e)}")
            return False, "File scan failed"

    def get_file_metadata(self, file_path: str) -> dict:
        """
        Get secure file metadata
        """
        try:
            path = Path(file_path)
            if not path.exists():
                return {}

            stats = path.stat()
            return {
                "filename": path.name,
                "size": stats.st_size,
                "created": datetime.fromtimestamp(stats.st_ctime).isoformat(),
                "modified": datetime.fromtimestamp(stats.st_mtime).isoformat(),
                "mime_type": mimetypes.guess_type(str(path))[0]
            }

        except Exception as e:
            logger.error(f"Error getting file metadata: {str(e)}")
            return {}


class SecureFileResponse:
    """
    Secure file download/response handler
    """

    @staticmethod
    async def send_file(
        file_path: str,
        user_id: str,
        inline: bool = False
    ) -> Tuple[bytes, dict]:
        """
        Securely send file to user
        """
        try:
            path = Path(file_path)

            # Validate path
            if not str(path).startswith(str(settings.SECURE_UPLOAD_PATH)):
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="Access denied"
                )

            # Verify file exists
            if not path.exists():
                raise HTTPException(
                    status_code=status.HTTP_404_NOT_FOUND,
                    detail="File not found"
                )

            # Read file
            async with aiofiles.open(path, 'rb') as f:
                content = await f.read()

            # Prepare headers
            filename = path.name
            content_type = mimetypes.guess_type(str(path))[0] or 'application/octet-stream'

            headers = {
                "Content-Type": content_type,
                "Content-Length": str(len(content)),
                "X-Content-Type-Options": "nosniff",
                "X-Frame-Options": "DENY",
                "Cache-Control": "private, no-cache, no-store, must-revalidate"
            }

            if inline:
                headers["Content-Disposition"] = f'inline; filename="{filename}"'
            else:
                headers["Content-Disposition"] = f'attachment; filename="{filename}"'

            # Add security headers for certain file types
            if content_type.startswith('text/html'):
                headers["Content-Security-Policy"] = "default-src 'none';"
                headers["X-XSS-Protection"] = "1; mode=block"

            return content, headers

        except HTTPException:
            raise
        except Exception as e:
            logger.error(f"File response error: {str(e)}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail="Failed to send file"
            )


# Create singleton instance
file_upload_security = FileUploadSecurity()
secure_file_response = SecureFileResponse()


# Export
__all__ = [
    'FileUploadSecurity',
    'SecureFileResponse',
    'file_upload_security',
    'secure_file_response'
]