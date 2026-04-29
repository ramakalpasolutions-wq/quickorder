/**
 * GET   /api/notifications - Get user notifications
 * PATCH /api/notifications - Mark as read
 * DELETE /api/notifications - Delete notification
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../lib/db/mongoose.js';
import Notification from '../../../lib/db/models/Notification.js';
import { requireAuth } from '../../../lib/middleware/rbac.js';
import { parsePagination, buildPaginationMeta } from '../../../lib/helpers.js';

// ─── GET /api/notifications ───────────────────────────────────────────────────
export async function GET(request) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const { searchParams } = new URL(request.url);
    const { page, limit, skip } = parsePagination(searchParams);
    const unreadOnly = searchParams.get('unread') === 'true';

    await connectDB();

    const filter = { userId: authUser.userId };
    if (unreadOnly) filter.isRead = false;

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Notification.countDocuments(filter),
      Notification.countDocuments({ userId: authUser.userId, isRead: false })
    ]);

    return NextResponse.json({
      success: true,
      data:    {
        notifications,
        unreadCount,
        pagination: buildPaginationMeta(total, page, limit)
      },
      message: 'Notifications fetched',
      error:   null
    });

  } catch (error) {
    console.error('GET /api/notifications error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to fetch notifications', error: error.message },
      { status: 500 }
    );
  }
}

// ─── PATCH /api/notifications - Mark read ────────────────────────────────────
export async function PATCH(request) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const body = await request.json();
    const { id, all } = body;

    await connectDB();

    if (all) {
      // Mark all as read
      await Notification.updateMany(
        { userId: authUser.userId, isRead: false },
        { $set: { isRead: true, readAt: new Date() } }
      );

      return NextResponse.json({
        success: true,
        data:    null,
        message: 'All notifications marked as read',
        error:   null
      });
    }

    if (id) {
      // Mark single as read
      const notification = await Notification.findOneAndUpdate(
        { _id: id, userId: authUser.userId },
        { $set: { isRead: true, readAt: new Date() } },
        { new: true }
      ).lean();

      if (!notification) {
        return NextResponse.json(
          { success: false, data: null, message: 'Notification not found', error: 'NOT_FOUND' },
          { status: 404 }
        );
      }

      return NextResponse.json({
        success: true,
        data:    notification,
        message: 'Notification marked as read',
        error:   null
      });
    }

    return NextResponse.json(
      { success: false, data: null, message: 'Provide id or all=true', error: 'VALIDATION_ERROR' },
      { status: 400 }
    );

  } catch (error) {
    console.error('PATCH /api/notifications error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to update notification', error: error.message },
      { status: 500 }
    );
  }
}

// ─── DELETE /api/notifications ────────────────────────────────────────────────
export async function DELETE(request) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json(
        { success: false, data: null, message: 'Notification ID required', error: 'VALIDATION_ERROR' },
        { status: 400 }
      );
    }

    await connectDB();

    const notification = await Notification.findOneAndDelete({
      _id:    id,
      userId: authUser.userId
    });

    if (!notification) {
      return NextResponse.json(
        { success: false, data: null, message: 'Notification not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data:    null,
      message: 'Notification deleted',
      error:   null
    });

  } catch (error) {
    console.error('DELETE /api/notifications error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to delete notification', error: error.message },
      { status: 500 }
    );
  }
}