const express = require('express');
const Product = require('../models/Product');
const requireAdminKey = require('../middleware/requireAdminKey');

const router = express.Router();

router.use(requireAdminKey);

router.get('/add-product', (req, res) => {
  res.render('admin-add-product', {
    message: null,
    error: null,
    adminKey: req.query.key || req.headers['x-admin-key'] || ''
  });
});

router.post('/add-product', async (req, res) => {
  try {
    const { title, description, price, imageUrl, pdfFilePath, adminKey } = req.body;

    if (!title || !description || !price || !imageUrl || !pdfFilePath) {
      return res.status(400).render('admin-add-product', {
        message: null,
        error: 'All fields are required.',
        adminKey: adminKey || ''
      });
    }

    const parsedPrice = Number(price);

    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      return res.status(400).render('admin-add-product', {
        message: null,
        error: 'Price must be a valid positive number.',
        adminKey: adminKey || ''
      });
    }

    await Product.create({
      title: title.trim(),
      description: description.trim(),
      price: parsedPrice,
      imageUrl: imageUrl.trim(),
      pdfFilePath: pdfFilePath.trim()
    });

    return res.render('admin-add-product', {
      message: 'Product added successfully.',
      error: null,
      adminKey: adminKey || ''
    });
  } catch (error) {
    return res.status(500).render('admin-add-product', {
      message: null,
      error: 'Failed to add product.',
      adminKey: req.body.adminKey || ''
    });
  }
});

module.exports = router;
