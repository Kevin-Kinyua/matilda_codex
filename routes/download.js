const express = require('express');
const path = require('path');
const fs = require('fs');

const Product = require('../models/Product');
const Order = require('../models/Order');
const validateDownloadToken = require('../middleware/validateDownloadToken');

const router = express.Router();

router.get('/download/:token', validateDownloadToken, async (req, res) => {
  try {
    const { orderId, productId, sessionId } = req.downloadPayload;

    const order = await Order.findById(orderId);
    if (!order || order.stripeSessionId !== sessionId || order.paymentStatus !== 'paid') {
      return res.status(403).send('Unauthorized download access.');
    }

    const product = await Product.findById(productId);
    if (!product || order.productId.toString() !== product._id.toString()) {
      return res.status(403).send('Invalid product access.');
    }

    const privateRoot = path.resolve(process.env.PRIVATE_FILES_DIR || path.join(__dirname, '..', 'private'));
    const sanitizedPath = path.normalize(product.pdfFilePath).replace(/^([.]{2}[/\\])+/, '');
    const fullFilePath = path.resolve(privateRoot, sanitizedPath);

    if (!fullFilePath.startsWith(privateRoot)) {
      return res.status(403).send('Invalid file path.');
    }

    if (!fs.existsSync(fullFilePath)) {
      return res.status(404).send('File not found.');
    }

    return res.download(fullFilePath, path.basename(fullFilePath));
  } catch (error) {
    return res.status(500).send('Failed to process download request.');
  }
});

module.exports = router;
