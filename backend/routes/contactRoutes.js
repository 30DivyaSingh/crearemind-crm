const router = require('express').Router();
const protect = require('../middleware/authMiddleware');
const c = require('../controllers/contactController');

router.use(protect);
router.route('/').get(c.getContacts).post(c.createContact);
router.route('/:id').get(c.getContact).patch(c.updateContact).delete(c.archiveContact);

router.use((err, req, res, next) => {
    if (['ValidationError', 'CastError'].includes(err.name)) {
        return res.status(400).json({ success: false, message: err.message });
    }
    next(err);
});

module.exports = router;