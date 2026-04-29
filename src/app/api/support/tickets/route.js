/**
 * GET  /api/support/tickets - List support tickets
 * POST /api/support/tickets - Create new support ticket
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../../lib/db/mongoose.js';
import SupportTicket from '../../../../lib/db/models/SupportTicket.js';
import { requireAuth } from '../../../../lib/middleware/rbac.js';
import {
  parsePagination,
  buildPaginationMeta,
  generateTicketNumber
} from '../../../../lib/helpers.js';

// ─── GET /api/support/tickets ─────────────────────────────────────────────────
export async function GET(request) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const { searchParams } = new URL(request.url);
    const { page, limit, skip } = parsePagination(searchParams);

    const status   = searchParams.get('status');
    const priority = searchParams.get('priority');
    const category = searchParams.get('category');
    const assigned = searchParams.get('assigned'); // 'me' | 'unassigned' | 'all'
    const search   = searchParams.get('search');

    await connectDB();

    // ── Build filter based on role ────────────────────────────────────────
    const filter = {};

    const adminRoles    = ['super_admin','national_head','zonal_head','regional_manager'];
    const supportRoles  = ['support_agent'];
    const isAdmin       = adminRoles.includes(authUser.role);
    const isSupport     = supportRoles.includes(authUser.role);

    if (isAdmin) {
      // Admins see all tickets
    } else if (isSupport) {
      // Support agents see their assigned + unassigned
      if (assigned === 'me') {
        filter.agentId = authUser.userId;
      } else if (assigned === 'unassigned') {
        filter.agentId = null;
      }
      // Default: support sees all non-closed tickets
      if (!assigned) {
        filter.status = { $ne: 'closed' };
      }
    } else {
      // Regular users see only their own tickets
      filter.userId = authUser.userId;
    }

    // Apply common filters
    if (status)   filter.status   = status;
    if (priority) filter.priority = priority;
    if (category) filter.category = category;

    if (search) {
      filter.$or = [
        { ticketNumber: { $regex: search, $options: 'i' } },
        { subject:      { $regex: search, $options: 'i' } }
      ];
    }

    const [tickets, total] = await Promise.all([
      SupportTicket.find(filter)
        .select('-messages') // Exclude messages from list view for performance
        .populate('userId',  'name phone avatarUrl')
        .populate('agentId', 'name phone')
        .populate('orderId', 'orderNumber status totalAmount')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      SupportTicket.countDocuments(filter)
    ]);

    // ── Get status counts for tabs ────────────────────────────────────────
    const statusCounts = await SupportTicket.aggregate([
      { $match: isAdmin ? {} : isSupport ? {} : { userId: authUser.userId } },
      { $group: { _id: '$status', count: { $sum: 1 } } }
    ]);

    const counts = statusCounts.reduce((acc, { _id, count }) => {
      acc[_id] = count;
      return acc;
    }, { open: 0, in_progress: 0, resolved: 0, closed: 0 });

    return NextResponse.json({
      success: true,
      data:    {
        tickets,
        counts,
        pagination: buildPaginationMeta(total, page, limit)
      },
      message: `Found ${total} tickets`,
      error:   null
    });

  } catch (error) {
    console.error('GET /api/support/tickets error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to fetch tickets', error: error.message },
      { status: 500 }
    );
  }
}

// ─── POST /api/support/tickets ────────────────────────────────────────────────
export async function POST(request) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const body = await request.json();
    const { subject, category, orderId, message, priority } = body;

    // Validate required fields
    if (!subject || !category || !message) {
      return NextResponse.json(
        { success: false, data: null, message: 'Subject, category, and message are required', error: 'VALIDATION_ERROR' },
        { status: 400 }
      );
    }

    const validCategories = ['order_not_delivered','wrong_items','payment_issue',
                             'refund','rider_complaint','store_complaint','app_issue','other'];
    if (!validCategories.includes(category)) {
      return NextResponse.json(
        { success: false, data: null, message: 'Invalid category', error: 'INVALID_CATEGORY' },
        { status: 400 }
      );
    }

    await connectDB();

    // Generate unique ticket number
    const ticketNumber = generateTicketNumber();

    // Determine priority based on category if not provided
    const autoPriority = {
      order_not_delivered: 'high',
      payment_issue:       'high',
      refund:              'high',
      wrong_items:         'medium',
      rider_complaint:     'medium',
      store_complaint:     'medium',
      app_issue:           'low',
      other:               'low'
    };

    const ticket = await SupportTicket.create({
      ticketNumber,
      userId:   authUser.userId,
      orderId:  orderId || null,
      subject:  subject.trim(),
      category,
      priority: priority || autoPriority[category] || 'medium',
      status:   'open',
      messages: [{
        senderId:   authUser.userId,
        message:    message.trim(),
        isInternal: false,
        createdAt:  new Date()
      }]
    });

    const populatedTicket = await SupportTicket.findById(ticket._id)
      .populate('userId',  'name phone')
      .populate('orderId', 'orderNumber status')
      .lean();

    return NextResponse.json(
      {
        success: true,
        data:    populatedTicket,
        message: `Ticket #${ticketNumber} created. Our team will respond shortly.`,
        error:   null
      },
      { status: 201 }
    );

  } catch (error) {
    console.error('POST /api/support/tickets error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to create ticket', error: error.message },
      { status: 500 }
    );
  }
}