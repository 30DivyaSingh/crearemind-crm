const router = require('express').Router();
const protect = require('../middleware/authMiddleware');
const c = require('../controllers/companyController');

router.use(protect);
router.route('/').get(c.getCompanies).post(c.createCompany);
router.route('/:id').get(c.getCompany).patch(c.updateCompany).delete(c.archiveCompany);

// Bad input should return 400, not 500
router.use(require('../middleware/validationErrorMiddleware'));

module.exports = router;