const express = require('express')
const router = express.Router();
const { protect, admin } = require("../middleware/authAdminMiddleware");
const { getProducts, getProductsById, createProduct, updateProduct, deleteProduct } = require("../controllers/productController")
const multer = require('multer');
const upload = multer( {dest: 'upload/'})

//all products
router.route('/').get(getProducts).post(protect, admin, upload.fields([{ name: 'image', maxCount: 1 }, { name: 'images', maxCount: 1 }, { name: 'imageUrl', maxCount: 1 }]), createProduct);
// specific products
router.route('/:id').get(getProductsById).put(protect, admin, upload.fields([{ name: 'image', maxCount: 1 }, { name: 'images', maxCount: 1 }, { name: 'imageUrl', maxCount: 1 }]), updateProduct).delete(protect, admin, deleteProduct);




module.exports = router;





