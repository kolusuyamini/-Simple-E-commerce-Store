const Product = require('./models/Product');

const sampleProducts = [
  {
    title: 'Wireless Noise-Canceling Headphones',
    description:
      'Over-ear wireless headphones with active noise cancellation, 30-hour battery life, plush memory foam ear cushions, and USB-C fast charging.',
    category: 'Electronics',
    price: 89.99,
    stock: 15,
    imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&auto=format&fit=crop&q=60',
  },
  {
    title: 'Minimalist Mechanical Keyboard',
    description:
      'Compact 75% mechanical keyboard with tactile switches, hot-swappable sockets, subtle white backlighting, and an aluminum top plate.',
    category: 'Electronics',
    price: 119.0,
    stock: 12,
    imageUrl: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600&auto=format&fit=crop&q=60',
  },
  {
    title: 'Everyday Canvas Backpack',
    description:
      'Water-resistant everyday backpack with a padded 15.6-inch laptop sleeve, hidden passport pocket, and breathable shoulder straps.',
    category: 'Accessories',
    price: 54.5,
    stock: 20,
    imageUrl: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=600&auto=format&fit=crop&q=60',
  },
  {
    title: 'Insulated Stainless Steel Bottle',
    description:
      'Double-wall vacuum insulated 750ml bottle that keeps drinks cold for 24 hours or hot for 12 hours with a leak-proof lid.',
    category: 'Lifestyle',
    price: 24.99,
    stock: 30,
    imageUrl: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=600&auto=format&fit=crop&q=60',
  },
  {
    title: 'Smart Fitness Watch',
    description:
      'Lightweight smartwatch featuring heart-rate and sleep tracking, 50+ workout modes, water resistance, and 7-day battery life.',
    category: 'Electronics',
    price: 74.0,
    stock: 10,
    imageUrl: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&auto=format&fit=crop&q=60',
  },
  {
    title: 'Ceramic Pour-Over Coffee Set',
    description:
      'Hand-finished ceramic dripper and matching server designed for clean, balanced manual pour-over coffee extraction.',
    category: 'Home & Kitchen',
    price: 38.0,
    stock: 18,
    imageUrl: 'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?w=600&auto=format&fit=crop&q=60',
  },
];

async function seedProductsIfEmpty() {
  const count = await Product.countDocuments();
  if (count === 0) {
    await Product.insertMany(sampleProducts);
    console.log('Seeded initial products into MongoDB');
  }
}

module.exports = seedProductsIfEmpty;