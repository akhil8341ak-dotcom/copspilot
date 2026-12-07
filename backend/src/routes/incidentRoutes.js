const express = require('express');
const router = express.Router();
const {
  createIncident,
  getIncidents,
  getIncidentById,
  assignIncident,
  updateIncidentStatus,
  generateReport,
} = require('../controllers/incidentController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect);

router.post('/', createIncident);
router.get('/', getIncidents);
router.get('/:id', getIncidentById);
router.put('/:id/assign', authorize('Administrator'), assignIncident);
router.put('/:id/status', authorize('Administrator', 'Officer'), updateIncidentStatus);
router.post('/:id/report', authorize('Administrator', 'Officer'), generateReport);

module.exports = router;
