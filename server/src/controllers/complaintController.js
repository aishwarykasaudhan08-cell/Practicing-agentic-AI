const supabase = require('../../config/supabase');
const {
  isValidUuid,
  validateCreateComplaint,
  validateUpdateComplaint,
  validateFilterQuery,
  canTransitionStatus,
} = require('../models/Complaint');

const COMPLAINT_COLUMNS =
  'id, title, description, category, hostel_block, room_number, status, student_id, warden_note, created_at, updated_at';

function handleDbError(error, res, next) {
  if (error && (error.code === '22P02' || error.code === '23514')) {
    return res.status(400).json({
      success: false,
      message: 'Invalid complaint data',
    });
  }
  return next(error);
}

async function createComplaint(req, res, next) {
  try {
    const result = validateCreateComplaint(req.body);
    if (!result.valid) {
      return res.status(400).json({
        success: false,
        message: result.message,
      });
    }

    const payload = {
      title: result.data.title,
      description: result.data.description,
      category: result.data.category,
      hostel_block: result.data.hostel_block,
      room_number: result.data.room_number,
      status: 'open',
      student_id: req.user.id,
    };

    const { data, error } = await supabase
      .from('complaints')
      .insert(payload)
      .select(COMPLAINT_COLUMNS)
      .single();

    if (error) {
      return handleDbError(error, res, next);
    }

    return res.status(201).json({
      success: true,
      data,
    });
  } catch (err) {
    return next(err);
  }
}

async function listComplaints(req, res, next) {
  try {
    const filterResult = validateFilterQuery(req.query);
    if (!filterResult.valid) {
      return res.status(400).json({
        success: false,
        message: filterResult.message,
      });
    }

    let query = supabase
      .from('complaints')
      .select(COMPLAINT_COLUMNS)
      .order('created_at', { ascending: false });

    if (req.user.role === 'student') {
      query = query.eq('student_id', req.user.id);
    }

    if (filterResult.data.status) {
      query = query.eq('status', filterResult.data.status);
    }
    if (filterResult.data.category) {
      query = query.eq('category', filterResult.data.category);
    }
    if (filterResult.data.hostel_block) {
      query = query.eq('hostel_block', filterResult.data.hostel_block);
    }

    const { data, error } = await query;

    if (error) {
      return handleDbError(error, res, next);
    }

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    return next(err);
  }
}

async function getComplaintById(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid complaint id',
      });
    }

    const { data, error } = await supabase
      .from('complaints')
      .select(COMPLAINT_COLUMNS)
      .eq('id', id)
      .maybeSingle();

    if (error) {
      return handleDbError(error, res, next);
    }

    if (!data) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found',
      });
    }

    if (req.user.role === 'student' && data.student_id !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden: cannot view another student complaint',
      });
    }

    return res.status(200).json({
      success: true,
      data,
    });
  } catch (err) {
    return next(err);
  }
}

async function updateComplaint(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid complaint id',
      });
    }

    const validation = validateUpdateComplaint(req.body);
    if (!validation.valid) {
      return res.status(400).json({
        success: false,
        message: validation.message,
      });
    }

    const { data: existing, error: fetchError } = await supabase
      .from('complaints')
      .select(COMPLAINT_COLUMNS)
      .eq('id', id)
      .maybeSingle();

    if (fetchError) {
      return handleDbError(fetchError, res, next);
    }

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found',
      });
    }

    if (
      validation.data.status !== undefined &&
      validation.data.status !== existing.status &&
      !canTransitionStatus(existing.status, validation.data.status)
    ) {
      return res.status(400).json({
        success: false,
        message: `Invalid status transition from ${existing.status} to ${validation.data.status}`,
      });
    }

    const updates = {
      ...validation.data,
      updated_at: new Date().toISOString(),
    };

    const { data: updated, error: updateError } = await supabase
      .from('complaints')
      .update(updates)
      .eq('id', id)
      .select(COMPLAINT_COLUMNS)
      .single();

    if (updateError) {
      return handleDbError(updateError, res, next);
    }

    return res.status(200).json({
      success: true,
      data: updated,
    });
  } catch (err) {
    return next(err);
  }
}

async function deleteComplaint(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidUuid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid complaint id',
      });
    }

    const { data: existing, error: fetchError } = await supabase
      .from('complaints')
      .select('id, status, student_id')
      .eq('id', id)
      .maybeSingle();

    if (fetchError) {
      return handleDbError(fetchError, res, next);
    }

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Complaint not found',
      });
    }

    if (req.user.role === 'student') {
      if (existing.student_id !== req.user.id) {
        return res.status(403).json({
          success: false,
          message: 'Forbidden: cannot delete another student complaint',
        });
      }
      if (existing.status !== 'open') {
        return res.status(400).json({
          success: false,
          message: 'Students can only delete complaints while status is open',
        });
      }
    }

    const { error: deleteError } = await supabase
      .from('complaints')
      .delete()
      .eq('id', id);

    if (deleteError) {
      return handleDbError(deleteError, res, next);
    }

    return res.status(200).json({
      success: true,
      data: { id },
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  createComplaint,
  listComplaints,
  getComplaintById,
  updateComplaint,
  deleteComplaint,
};
