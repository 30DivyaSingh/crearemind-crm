const router = require("express").Router();
const protect = require("../middleware/authMiddleware");
const c = require("../controllers/dealController");

router.use(protect);
router.route("/").get(c.getDeals).post(c.addDeal);
router.route("/:id").get(c.getDeal).patch(c.editDeal).delete(c.archiveDeal);

// Bad input should return 400, not 500
router.use(require("../middleware/validationErrorMiddleware"));

module.exports = router;