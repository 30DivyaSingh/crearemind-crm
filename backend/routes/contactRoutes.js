const router = require('express').Router();
const protect = require('../middleware/authMiddleware');
const c = require('../controllers/contactController');

router.use(protect);
router.route('/').get(c.getContacts).post(c.createContact);
router.route('/:id').get(c.getContact).patch(c.updateContact).delete(c.archiveContact);

router.use(require('../middleware/validationErrorMiddleware'));

module.exports = router;