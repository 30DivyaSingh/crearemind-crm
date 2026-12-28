const router = require('express').Router();
const protect = require('../middleware/authMiddleware');
const c = require('../controllers/leadController');
const { convertLead } = require('../controllers/leadConversionController');

router.use(protect);
router.route('/').get(c.getLeads).post(c.createLead);
router.route('/:id').get(c.getLead).patch(c.updateLead).delete(c.archiveLead);
router.post('/:id/convert', convertLead);

router.use(require('../middleware/validationErrorMiddleware'));

module.exports = router;