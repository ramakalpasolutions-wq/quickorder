/**
 * GET   /api/support/tickets/[id] - Get single ticket
 * PATCH /api/support/tickets/[id] - Update ticket (assign, status, refund)
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../../../lib/db/mongoose.js';
import SupportTicket from '../../../../../lib/db/models/SupportTicket.js';
import Order from '../../../../../lib/db/models/Order.js';
import { requireAuth } from '../../../../../lib/middleware/rbac.js';

// ─── GET /api/support/tickets/[id] ───────────────────────────────────────────
export async function GET(request, { params }) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const { id } = await params;

    await connectDB();

    const ticket = await SupportTicket.findById(id)
      .populate('userId',  'name phone email avatarUrl')
      .populate('agentId', 'name phone')
      .populate('orderId', 'orderNumber status totalAmount items deliveryAddress createdAt')
      .lean();

    if (!ticket) {
      return NextResponse.json(
        { success: false, data: null, message: 'Ticket not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    // Access control
    const adminRoles  = ['super_admin','national_head','regional_manager'];
    const supportRole = authUser.role === 'support_agent';
    const isAdmin     = adminRoles.includes(authUser.role);
    const isOwner     = ticket.userId?._id?.toString() === authUser.userId;

    if (!isAdmin && !supportRole && !isOwner) {
      return NextResponse.json(
        { success: false, data: null, message: 'Access denied', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    // Filter internal messages for non-admin/support users
    if (!isAdmin && !supportRole) {
      ticket.messages = ticket.messages.filter(m => !m.isInternal);
    }

    return NextResponse.json({
      success: true,
      data:    ticket,
      message: 'Ticket fetched',
      error:   null
    });

  } catch (error) {
    console.error('GET /api/support/tickets/[id] error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to fetch ticket', error: error.message },
      { status: 500 }
    );
  }
}

// ─── PATCH /api/support/tickets/[id] ─────────────────────────────────────────
export async function PATCH(request, { params }) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const { id }  = await params;
    const body    = await request.json();
    const { action, status, agentId, priority, refundAmount, refundReason } = body;

    await connectDB();

    const ticket = await SupportTicket.findById(id).lean();

    if (!ticket) {
      return NextResponse.json(
        { success: false, data: null, message: 'Ticket not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    const adminRoles  = ['super_admin','national_head','regional_manager'];
    const supportRole = authUser.role === 'support_agent';
    const isAdmin     = adminRoles.includes(authUser.role);
    const isOwner     = ticket.userId?.toString() === authUser.userId;

    // Only support/admin can update tickets (except owners closing them)
    if (!isAdmin && !supportRole && !(isOwner && action === 'close')) {
      return NextResponse.json(
        { success: false, data: null, message: 'Insufficient permissions', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const updates = {};

    // Handle different actions
    if (action === 'assign' && agentId) {
      updates.agentId = agentId;
      updates.status  = 'in_progress';
    }

    if (action === 'assign_self') {
      updates.agentId = authUser.userId;
      updates.status  = 'in_progress';
    }

    if (action === 'resolve') {
      updates.status     = 'resolved';
      updates.resolvedAt = new Date();
    }

    if (action === 'close') {
      updates.status = 'closed';
    }

    if (action === 'escalate') {
      updates.priority = 'urgent';
      updates.status   = 'in_progress';
    }

    if (action === 'refund' && refundAmount && isAdmin || supportRole) {
      updates.refundAmount    = refundAmount;
      updates.isRefundIssued  = true;

      // Trigger refund via the refund API internally
      if (ticket.orderId) {
        try {
          const order = await Order.findById(ticket.orderId)
            .select('customerId totalAmount paymentStatus')
            .lean();

          if (order && order.paymentStatus === 'paid') {
            // Import and call refund logic directly
            const { default: User }          = await import('../../../../../lib/db/models/User.js');
            const { default: WalletTransaction } = await import('../../../../../lib/db/models/WalletTransaction.js');

            const updatedUser = await User.findByIdAndUpdate(
              order.customerId,
              { $inc: { walletBalance: refundAmount } },
              { new: true }
            ).lean();

            await WalletTransaction.create({
              userId:       order.customerId,
              type:         'refund',
              amount:       refundAmount,
              balanceAfter: updatedUser.walletBalance,
              description:  `Support refund for ticket #${ticket.ticketNumber}: ${refundReason || 'Support decision'}`,
              orderId:      ticket.orderId
            });
          }
        } catch (refundError) {
          console.error('Refund processing error:', refundError.message);
        }
      }
    }

    // Direct status update
    if (status && !action) {
      const validStatuses = ['open','in_progress','resolved','closed'];
      if (validStatuses.includes(status)) {
        updates.status = status;
        if (status === 'resolved') updates.resolvedAt = new Date();
      }
    }

    // Priority update
    if (priority) {
      const validPriorities = ['low','medium','high','urgent'];
      if (validPriorities.includes(priority)) updates.priority = priority;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { success: false, data: null, message: 'No valid updates provided', error: 'NO_UPDATES' },
        { status: 400 }
      );
    }

    const updatedTicket = await SupportTicket.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true }
    )
    .populate('userId',  'name phone')
    .populate('agentId', 'name phone')
    .lean();

    return NextResponse.json({
      success: true,
      data:    updatedTicket,
      message: 'Ticket updated successfully',
      error:   null
    });

  } catch (error) {
    console.error('PATCH /api/support/tickets/[id] error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to update ticket', error: error.message },
      { status: 500 }
    );
  }
}