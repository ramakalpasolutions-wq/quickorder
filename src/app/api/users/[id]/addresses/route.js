/**
 * GET    /api/users/[id]/addresses - Get user addresses
 * POST   /api/users/[id]/addresses - Add new address
 * PUT    /api/users/[id]/addresses - Update address
 * DELETE /api/users/[id]/addresses - Remove address
 */

import { NextResponse } from 'next/server';
import connectDB from '../../../../../lib/db/mongoose.js';
import User from '../../../../../lib/db/models/User.js';
import { requireAuth } from '../../../../../lib/middleware/rbac.js';

// ─── Helper: verify ownership ─────────────────────────────────────────────────
async function verifyOwnership(authUser, targetId) {
  const adminRoles = ['super_admin', 'support_agent'];
  const isSelf  = authUser.userId === targetId;
  const isAdmin = adminRoles.includes(authUser.role);
  return isSelf || isAdmin;
}

// ─── GET /api/users/[id]/addresses ───────────────────────────────────────────
export async function GET(request, { params }) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const { id } = await params;

    if (!(await verifyOwnership(authUser, id))) {
      return NextResponse.json(
        { success: false, data: null, message: 'Access denied', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    await connectDB();

    const user = await User.findById(id).select('addresses').lean();

    if (!user) {
      return NextResponse.json(
        { success: false, data: null, message: 'User not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data:    { addresses: user.addresses || [] },
      message: 'Addresses fetched successfully',
      error:   null
    });

  } catch (error) {
    console.error('GET /api/users/[id]/addresses error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to fetch addresses', error: error.message },
      { status: 500 }
    );
  }
}

// ─── POST /api/users/[id]/addresses - Add address ────────────────────────────
export async function POST(request, { params }) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const { id } = await params;

    if (!(await verifyOwnership(authUser, id))) {
      return NextResponse.json(
        { success: false, data: null, message: 'Access denied', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { label, fullAddress, landmark, city, state, pincode, lat, lng, isDefault } = body;

    if (!fullAddress) {
      return NextResponse.json(
        { success: false, data: null, message: 'Full address is required', error: 'VALIDATION_ERROR' },
        { status: 400 }
      );
    }

    await connectDB();

    // Max 5 addresses per user
    const user = await User.findById(id).select('addresses');
    if (!user) {
      return NextResponse.json(
        { success: false, data: null, message: 'User not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    if (user.addresses.length >= 5) {
      return NextResponse.json(
        { success: false, data: null, message: 'Maximum 5 addresses allowed. Please delete one first.', error: 'MAX_ADDRESSES' },
        { status: 400 }
      );
    }

    // If new address is default, unset others
    if (isDefault) {
      await User.findByIdAndUpdate(id, {
        $set: { 'addresses.$[].isDefault': false }
      });
    }

    const newAddress = {
      label:       label || 'home',
      fullAddress,
      landmark:    landmark || '',
      city:        city    || '',
      state:       state   || '',
      pincode:     pincode || '',
      lat:         lat     || null,
      lng:         lng     || null,
      isDefault:   isDefault || user.addresses.length === 0 // First address is default
    };

    const updatedUser = await User.findByIdAndUpdate(
      id,
      { $push: { addresses: newAddress } },
      { new: true }
    ).select('addresses').lean();

    return NextResponse.json(
      {
        success: true,
        data:    { addresses: updatedUser.addresses },
        message: 'Address added successfully',
        error:   null
      },
      { status: 201 }
    );

  } catch (error) {
    console.error('POST /api/users/[id]/addresses error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to add address', error: error.message },
      { status: 500 }
    );
  }
}

// ─── PUT /api/users/[id]/addresses - Update address ─────────────────────────
export async function PUT(request, { params }) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const { id } = await params;

    if (!(await verifyOwnership(authUser, id))) {
      return NextResponse.json(
        { success: false, data: null, message: 'Access denied', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { addrId, ...updates } = body;

    if (!addrId) {
      return NextResponse.json(
        { success: false, data: null, message: 'Address ID is required', error: 'VALIDATION_ERROR' },
        { status: 400 }
      );
    }

    await connectDB();

    // If setting as default, unset others first
    if (updates.isDefault) {
      await User.findByIdAndUpdate(id, {
        $set: { 'addresses.$[].isDefault': false }
      });
    }

    // Build update with positional operator
    const updateFields = {};
    const allowedFields = ['label','fullAddress','landmark','city','state','pincode','lat','lng','isDefault'];

    allowedFields.forEach(field => {
      if (updates[field] !== undefined) {
        updateFields[`addresses.$.${field}`] = updates[field];
      }
    });

    const user = await User.findOneAndUpdate(
      { _id: id, 'addresses._id': addrId },
      { $set: updateFields },
      { new: true }
    ).select('addresses').lean();

    if (!user) {
      return NextResponse.json(
        { success: false, data: null, message: 'Address not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data:    { addresses: user.addresses },
      message: 'Address updated successfully',
      error:   null
    });

  } catch (error) {
    console.error('PUT /api/users/[id]/addresses error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to update address', error: error.message },
      { status: 500 }
    );
  }
}

// ─── DELETE /api/users/[id]/addresses - Remove address ───────────────────────
export async function DELETE(request, { params }) {
  try {
    const authResult = await requireAuth(request);
    if (authResult instanceof Response) return authResult;
    const { user: authUser } = authResult;

    const { id } = await params;

    if (!(await verifyOwnership(authUser, id))) {
      return NextResponse.json(
        { success: false, data: null, message: 'Access denied', error: 'FORBIDDEN' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const addrId = searchParams.get('addrId');

    if (!addrId) {
      return NextResponse.json(
        { success: false, data: null, message: 'Address ID is required', error: 'VALIDATION_ERROR' },
        { status: 400 }
      );
    }

    await connectDB();

    const user = await User.findByIdAndUpdate(
      id,
      { $pull: { addresses: { _id: addrId } } },
      { new: true }
    ).select('addresses').lean();

    if (!user) {
      return NextResponse.json(
        { success: false, data: null, message: 'User not found', error: 'NOT_FOUND' },
        { status: 404 }
      );
    }

    // If we deleted the default address, set the first remaining as default
    if (user.addresses.length > 0 && !user.addresses.some(a => a.isDefault)) {
      await User.findOneAndUpdate(
        { _id: id, 'addresses._id': user.addresses[0]._id },
        { $set: { 'addresses.$.isDefault': true } }
      );
    }

    return NextResponse.json({
      success: true,
      data:    { addresses: user.addresses },
      message: 'Address removed successfully',
      error:   null
    });

  } catch (error) {
    console.error('DELETE /api/users/[id]/addresses error:', error);
    return NextResponse.json(
      { success: false, data: null, message: 'Failed to remove address', error: error.message },
      { status: 500 }
    );
  }
}