const express = require('express');
const Product = require('../models/Product');

const router = express.Router();

// Get all products (supports optional ?search= and ?category=)
router.get('/', async (req, res) => {
  try {
    const { search, category } = req.query;
    const filter = {};

    if (category && category !== 'All') {
      filter.category = category;
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [{ title: regex }, { description: regex }, { category: regex }];
    }

    const products = await Product.find(filter).sort({ createdAt: -1 });
    res.json(products);
  } catch (err) {
    res.status(500).json({ message: 'Failed to load products.', error: err.message });
  }
});

// Get single product by ID (Product Details)
router.get('/:id', async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ message: 'Product not found.' });
    }
    res.json(product);
  } catch (err) {
    res.status(400).json({ message: 'Invalid product ID.', error: err.message });
  }
});

// Create a product (helpful for testing via API or admin)
router.post('/', async (req, res) => {
  try {
    const { title, description, category, price, stock, imageUrl } = req.body;
    if (!title || !description || price === undefined) {
      return res.status(400).json({ message: 'Title, description, and price are required.' });
    }

    const product = await Product.create({
      title: title.trim(),
      description: description.trim(),
      category: (category || 'General').trim(),
      price: Number(price),
      stock: Number(stock ?? 10),
      imageUrl: (imageUrl || '').trim(),
    });

    res.status(201).json(product);
  } catch (err) {
    res.status(500).json({ message: 'Failed to create product.', error: err.message });
  }
});

module.exports = router;