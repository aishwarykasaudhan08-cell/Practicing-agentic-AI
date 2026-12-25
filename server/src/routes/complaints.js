const express = require('express');
const { requireAuth, requireRole } = require('../middleware');
const {
  createComplaint,
  listComplaints,
  getComplaintById,
  updateComplaint,
  deleteComplaint,
} = require('../controllers/complaintController');

const router = express.Router();

router.use(requireAuth);

router.post('/', requireRole('student'), createComplaint);
router.get('/', listComplaints);
router.get('/:id', getComplaintById);
router.patch('/:id', requireRole('warden'), updateComplaint);
router.delete('/:id', deleteComplaint);

module.exports = router;
