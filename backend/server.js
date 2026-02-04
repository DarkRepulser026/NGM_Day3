const express = require('express');
const cors = require('cors');
const { Low } = require('lowdb');
const { JSONFile } = require('lowdb/node');
const path = require('path');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

// Setup lowdb
const dbFile = path.join(__dirname, 'db.json');
const adapter = new JSONFile(dbFile);
const db = new Low(adapter, { products: [] });


async function startServer() {
  await db.read();
  if (!db.data) {
    db.data = { products: [] };
    await db.write();
  }

  // Get all products
  app.get('/products', async (req, res) => {
    res.json(db.data.products);
  });

  // Get product by id
  app.get('/products/:id', async (req, res) => {
    const product = db.data.products.find(p => p.id == req.params.id);
    if (product) res.json(product);
    else res.status(404).json({ error: 'Not found' });
  });

  // Create product
  app.post('/products', async (req, res) => {
    const newProduct = req.body;
    newProduct.id = Date.now();
    db.data.products.push(newProduct);
    await db.write();
    res.status(201).json(newProduct);
  });

  // Update product
  app.put('/products/:id', async (req, res) => {
    const idx = db.data.products.findIndex(p => p.id == req.params.id);
    if (idx !== -1) {
      db.data.products[idx] = { ...db.data.products[idx], ...req.body };
      await db.write();
      res.json(db.data.products[idx]);
    } else {
      res.status(404).json({ error: 'Not found' });
    }
  });

  // Delete product
  app.delete('/products/:id', async (req, res) => {
    const idx = db.data.products.findIndex(p => p.id == req.params.id);
    if (idx !== -1) {
      const deleted = db.data.products.splice(idx, 1);
      await db.write();
      res.json(deleted[0]);
    } else {
      res.status(404).json({ error: 'Not found' });
    }
  });

  app.listen(PORT, () => {
    console.log(`Backend running on http://localhost:${PORT}`);
  });
}

startServer();