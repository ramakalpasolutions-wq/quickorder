/**
 * POST /api/upload
 * Upload images to Cloudinary
 * Supports store images, product images, avatars
 */

import { NextResponse } from 'next/server';
import { requireAuth } from '../../../lib/middleware/rbac.js';

// ─── Upload to Cloudinary ─────────────────────────────────────────────────────
async function uploadToCloudinary(buffer, folder, filename) {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey    = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || cloudName === 'placeholder') {
    // Return demo URL if Cloudinary not configured
    return {
      url:       `https://via.placeholder.com/400x300?text=${encodeURIComponent(filename)}`,
      publicId:  `demo/${filename}`,
      demo:       true
    };
  }

  // Convert buffer to base64
  const base64   = buffer.toString('base64');
  const dataUri  = `data:image/jpeg;base64,${base64}`;

  // Build signature for authenticated upload
  const timestamp = Math.round(Date.now() / 1000);
  const crypto    = await import('crypto');
  const signature = crypto.default
    .createHash('sha1')
    .update(`folder=${folder}&timestamp=${timestamp}&upload_preset=${process.env.CLOUDINARY_UPLOAD_PRESET || ''}${apiSecret}`)
    .digest('hex');

  const formData = new FormData();
  formData.append('file',      dataUri);
  formData.append('folder',    folder);
  formData.append('timestamp', timestamp);
  formData.append('api_key',   apiKey);
  formData.append('signature', signature);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    { method: 'POST', body: formData }
  );

  if (!response.ok) {
    throw new Error('Cloudinary upload failed');
  }

  const data = await response.json();
  return { url: data.secure_url, publicId: data.public_id };
}

export async function POST(request) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    // Parse multipart form data
    const formData = await request.formData();
    const file     = formData.get('file');
    const folder   = formData.get('folder') || 'general';

    if (!file) {
      return NextResponse.json(
        { success: false, data: null, message: 'No file provided', error: 'NO_FILE' },
        { status: 400 }
      );
    }

    // ── Validate file type ────────────────────────────────────────────────
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif'];
    if (!validTypes.includes(file.type)) {
      return NextResponse.json(
        { success: false, data: null, message: 'Invalid file type. Only JPEG, PNG, WebP, GIF allowed.', error: 'INVALID_TYPE' },
        { status: 400 }
      );
    }

    // ── Validate file size (max 5MB) ──────────────────────────────────────
    const maxSize = 5 * 1024 * 1024; // 5MB
    if (file.size > maxSize) {
      return NextResponse.json(
        { success: false, data: null, message: 'File too large. Maximum size is 5MB.', error: 'FILE_TOO_LARGE' },
        { status: 400 }
      );
    }

    // ── Determine upload folder based on type ─────────────────────────────
    const folderMap = {
      store:   `quickdrop/stores/${authUser.userId}`,
      product: `quickdrop/products`,
      avatar:  `quickdrop/avatars`,
      general: `quickdrop/general`
    };

    const uploadFolder = folderMap[folder] || folderMap.general;

    // ── Convert to buffer and upload ──────────────────────────────────────
    const bytes    = await file.arrayBuffer();
    const buffer   = Buffer.from(bytes);
    const filename = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');

    const result = await uploadToCloudinary(buffer, uploadFolder, filename);

    return NextResponse.json({
      success: true,
      data:    {
        url:      result.url,
        publicId: result.publicId,
        demo:     result.demo || false
      },
      message: 'Image uploaded successfully',
      error:   null
    });

  } catch (error) {
    console.error('POST /api/upload error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to upload image', error: error.message },
      { status: 500 }
    );
  }
}