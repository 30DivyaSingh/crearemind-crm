const router = require('express').Router();
const protect = require('../middleware/authMiddleware');
const c = require('../controllers/companyController');

router.use(protect);
router.route('/').get(c.getCompanies).post(c.createCompany);
router.route('/:id').get(c.getCompany).patch(c.updateCompany).delete(c.archiveCompany);

// Bad input should return 400, not 500
router.use((err, req, res, next) => {
    if (['ValidationError', 'CastError'].includes(err.name)) {
        return res.status(400).json({ success: false, message: err.message });
    }
    next(err);
});

module.exports = router;