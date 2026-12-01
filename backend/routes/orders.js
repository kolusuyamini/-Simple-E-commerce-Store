const express = require('express');
const Order = require('../models/Order');
const Product = require('../models/Product');
const auth = require('../middleware/authMiddleware');

const router = express.Router();

// Get orders for logged-in user
router.get('/my', auth, async (req, res) => {
  try {
    const orders = await Order.find({ user: req.userId }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: 'Failed to load orders.', error: err.message });
  }
});

// Place a new order from cart items
router.post('/', auth, async (req, res) => {
  try {
    const { items, shippingAddress } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: 'Your cart is empty.' });
    }

    if (!shippingAddress || !shippingAddress.trim()) {
      return res.status(400).json({ message: 'Shipping address is required.' });
    }

    let totalAmount = 0;
    const verifiedItems = [];

    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (!product) {
        return res.status(404).json({ message: `Product not found: ${item.title || 'item'}` });
      }

      const qty = Number(item.quantity);
      if (!Number.isInteger(qty) || qty < 1) {
        return res.status(400).json({ message: `Invalid quantity for ${product.title}` });
      }

      if (product.stock < qty) {
        return res.status(400).json({
          message: `Insufficient stock for ${product.title} (${product.stock} available).`,
        });
      }

      product.stock -= qty;
      await product.save();

      totalAmount += product.price * qty;
      verifiedItems.push({
        product: product._id,
        title: product.title,
        price: product.price,
        quantity: qty,
      });
    }

    const order = await Order.create({
      user: req.userId,
      items: verifiedItems,
      totalAmount: Number(totalAmount.toFixed(2)),
      shippingAddress: shippingAddress.trim(),
      status: 'Confirmed',
    });

    res.status(201).json(order);
  } catch (err) {
    res.status(500).json({ message: 'Order processing failed.', error: err.message });
  }
});

module.exports = router;