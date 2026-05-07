const router = require('express').Router();
const ctrl = require('../controllers/category.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');

// Public — used by the storefront and the vendor product form
router.get('/', ctrl.listCategories);

// Authenticated — vendors can propose a category, admins can always create.
// To lock this down to admins only, change the line below to:
//   router.post('/', authenticate, authorize('admin'), ctrl.createCategory);
router.post('/', authenticate, authorize('vendor', 'admin'), ctrl.createCategory);

module.exports = router;