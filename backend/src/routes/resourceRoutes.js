const express = require('express');
const router = express.Router();
const {
  getResources,
  updateResourceStatus,
  createResource,
} = require('../controllers/resourceController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.use(protect);

router.get('/', authorize('Administrator', 'Officer'), getResources);
router.post('/', authorize('Administrator'), createResource);
router.put('/:id/status', authorize('Administrator', 'Officer'), updateResourceStatus);

module.exports = router;
