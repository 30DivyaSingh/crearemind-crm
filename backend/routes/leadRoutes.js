const router = require('express').Router();
const protect = require('../middleware/authMiddleware');
const c = require('../controllers/leadController');

router.use(protect);
router.route('/').get(c.getLeads).post(c.createLead);
router.route('/:id').get(c.getLead).patch(c.updateLead).delete(c.archiveLead);

router.use(require('../middleware/validationErrorMiddleware'));

module.exports = router;