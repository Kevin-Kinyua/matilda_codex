require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const path = require('path');
const Stripe = require('stripe');

const Order = require('./models/Order');
const storeRoutes = require('./routes/store');
const adminRoutes = require('./routes/admin');
const downloadRoutes = require('./routes/download');

const app = express();

const requiredEnv = ['MONGODB_URI', 'STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET', 'DOWNLOAD_TOKEN_SECRET', 'BASE_URL'];
const missingRequiredEnv = requiredEnv.filter((key) => !process.env[key]);

if (missingRequiredEnv.length > 0) {
  console.warn(`Missing required environment variables: ${missingRequiredEnv.join(', ')}`);
}

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || '');

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use('/public', express.static(path.join(__dirname, 'public')));

app.post('/webhook/stripe', express.raw({ type: 'application/json' }), async (req, res) => {
  const sig = req.headers['stripe-signature'];

  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object;

    try {
      const productId = session.metadata?.productId;
      if (!productId) {
        return res.status(400).send('Missing product metadata');
      }

      const existingOrder = await Order.findOne({ stripeSessionId: session.id });
      if (!existingOrder) {
        await Order.create({
          productId,
          stripeSessionId: session.id,
          email: session.customer_details?.email || session.customer_email || 'unknown@example.com',
          paymentStatus: session.payment_status
        });
      }
    } catch (error) {
      return res.status(500).send('Webhook processing failed');
    }
  }

  return res.json({ received: true });
});

app.use(express.urlencoded({ extended: false }));
app.use(express.json());

app.use((req, res, next) => {
  req.stripe = stripe;
  next();
});

app.use('/', storeRoutes);
app.use('/admin', adminRoutes);
app.use('/', downloadRoutes);

app.use((req, res) => {
  res.status(404).render('404');
});

const PORT = process.env.PORT || 3000;

async function bootstrap() {
  if (!process.env.MONGODB_URI) {
    console.error('MONGODB_URI is required.');
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI);
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to connect to MongoDB:', err.message);
    process.exit(1);
  }
}

bootstrap();
