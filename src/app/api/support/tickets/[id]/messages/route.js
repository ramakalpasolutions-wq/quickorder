/**
 * POST /api/support/tickets/[id]/messages
 * Add a message to a support ticket thread
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../../../../lib/db/mongoose.js';
import SupportTicket from '../../../../../../lib/db/models/SupportTicket.js';
import { requireAuth } from '../../../../../../lib/middleware/rbac.js';

export async function POST(request, { params }) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const { id }   = await params;
    const body     = await request.json();
    const { message, isInternal = false } = body;

    if (!message?.trim()) {
      return NextResponse.json(
        { success: false, data: null, message: 'Message cannot be empty', error: 'EMPTY_MESSAGE' },
        { status: 400 }
      );
    }

    await connectDB();

    const ticket = await SupportTicket.findById(id).lean();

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
    const isOwner     = ticket.userId?.toString() === authUser.userId;

    if (!isAdmin && !supportRole && !isOwner) {
      return NextResponse.json(
        { success: false, data: null, message: 'Access denied', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    // Closed tickets cannot receive messages
    if (ticket.status === 'closed') {
      return NextResponse.json(
        { success: false, data: null, message: 'Cannot add messages to a closed ticket', error: 'TICKET_CLOSED' },
        { status: 400 }
      );
    }

    // Only support/admin can send internal messages
    const canSendInternal = isAdmin || supportRole;

    const newMessage = {
      senderId:   authUser.userId,
      message:    message.trim(),
      isInternal: canSendInternal ? isInternal : false,
      createdAt:  new Date()
    };

    // Add message and update status
    const statusUpdate = isOwner ? {} : { status: 'in_progress' };

    const updatedTicket = await SupportTicket.findByIdAndUpdate(
      id,
      {
        $push: { messages: newMessage },
        $set:  statusUpdate
      },
      { new: true }
    )
    .populate('userId',                 'name phone avatarUrl')
    .populate('agentId',                'name phone')
    .populate('messages.senderId',      'name phone avatarUrl role')
    .lean();

    // Get just the new message
    const addedMessage = updatedTicket.messages[updatedTicket.messages.length - 1];

    return NextResponse.json(
      {
        success: true,
        data:    { message: addedMessage, ticket: updatedTicket },
        message: 'Message sent',
        error:   null
      },
      { status: 201 }
    );

  } catch (error) {
    console.error('POST /api/support/tickets/[id]/messages error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to send message', error: error.message },
      { status: 500 }
    );
  }
}