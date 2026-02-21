const express = require('express');
const jwt = require('jsonwebtoken');

const Product = require('../models/Product');
const Order = require('../models/Order');

const router = express.Router();

router.get('/', async (req, res) => {
  const products = await Product.find().sort({ createdAt: -1 });
  res.render('home', {
    products,
    publishableKey: process.env.STRIPE_PUBLISHABLE_KEY
  });
});

router.post('/create-checkout-session', async (req, res) => {
  try {
    const { productId } = req.body;

    if (!productId) {
      return res.status(400).json({ error: 'Product is required' });
    }

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const session = await req.stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],
      customer_creation: 'always',
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: 'usd',
            unit_amount: Math.round(product.price * 100),
            product_data: {
              name: product.title,
              description: product.description,
              images: product.imageUrl.startsWith('http') ? [product.imageUrl] : []
            }
          }
        }
      ],
      success_url: `${process.env.BASE_URL}/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.BASE_URL}/cancel`,
      metadata: {
        productId: product._id.toString()
      }
    });

    return res.json({ id: session.id });
  } catch (error) {
    return res.status(500).json({ error: 'Unable to create Stripe checkout session.' });
  }
});

router.get('/success', async (req, res) => {
  const { session_id: sessionId } = req.query;

  if (!sessionId) {
    return res.status(400).render('success', { error: 'Missing session id.', downloadUrl: null });
  }

  try {
    const session = await req.stripe.checkout.sessions.retrieve(sessionId);

    if (session.payment_status !== 'paid') {
      return res.status(400).render('success', {
        error: 'Payment is not completed yet.',
        downloadUrl: null
      });
    }

    let order = await Order.findOne({ stripeSessionId: sessionId });

    if (!order) {
      const productId = session.metadata?.productId;
      if (!productId) {
        return res.status(202).render('success', {
          error: 'Payment received. Your order is being finalized, refresh in a moment.',
          downloadUrl: null
        });
      }

      order = await Order.create({
        productId,
        stripeSessionId: session.id,
        email: session.customer_details?.email || session.customer_email || 'unknown@example.com',
        paymentStatus: session.payment_status
      });
    }

    const product = await Product.findById(order.productId);
    if (!product) {
      return res.status(404).render('success', { error: 'Product not found.', downloadUrl: null });
    }

    const token = jwt.sign(
      {
        orderId: order._id.toString(),
        productId: product._id.toString(),
        sessionId: order.stripeSessionId
      },
      process.env.DOWNLOAD_TOKEN_SECRET,
      { expiresIn: process.env.DOWNLOAD_LINK_EXPIRY || '30m' }
    );

    return res.render('success', {
      error: null,
      downloadUrl: `/download/${token}`
    });
  } catch (error) {
    return res.status(500).render('success', {
      error: 'Unable to verify payment session.',
      downloadUrl: null
    });
  }
});

router.get('/cancel', (req, res) => {
  res.render('cancel');
});

module.exports = router;
