const router = require('express').Router();
const protect = require('../middleware/authMiddleware');
const c = require('../controllers/leadController');

router.use(protect);
router.route('/').get(c.getLeads).post(c.createLead);
router.route('/:id').get(c.getLead).patch(c.updateLead).delete(c.archiveLead);

router.use((err, req, res, next) => {
    if (['ValidationError', 'CastError'].includes(err.name)) {
        return res.status(400).json({ success: false, message: err.message });
    }
    next(err);
});

module.exports = router;