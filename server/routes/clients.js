const express = require('express');
const router = express.Router();
const Client = require('../models/Client');
const Artwork = require('../models/Artwork');

// GET all clients
router.get('/', async (req, res) => {
  try {
    const clients = await Client.find().sort({ name: 1 });
    res.json(clients);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET client by ID (with artworks sold to this client)
router.get('/:id', async (req, res) => {
  try {
    const client = await Client.findById(req.params.id);
    if (!client) return res.status(404).json({ error: 'Client not found' });

    // יצירות שנמכרו ללקוח זה
    const soldArtworks = await Artwork.find({ soldToClientId: req.params.id })
      .select('title artistName imageUrl price saleStatus inventory')
      .sort({ updatedAt: -1 });

    res.json({ ...client.toObject(), soldArtworks });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET artworks by client ID
router.get('/:id/artworks', async (req, res) => {
  try {
    const artworks = await Artwork.find({ soldToClientId: req.params.id })
      .sort({ updatedAt: -1 });
    res.json(artworks);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// CREATE client
router.post('/', async (req, res) => {
  try {
    const newClient = new Client(req.body);
    await newClient.save();
    res.status(201).json(newClient);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// UPDATE client
router.put('/:id', async (req, res) => {
  try {
    const client = await Client.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!client) return res.status(404).json({ error: 'Client not found' });
    res.json(client);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE client (מנתק יצירות לפני מחיקה)
router.delete('/:id', async (req, res) => {
  try {
    const client = await Client.findById(req.params.id);
    if (!client) return res.status(404).json({ error: 'Client not found' });

    // ניתוק יצירות מהלקוח
    await Artwork.updateMany(
      { soldToClientId: req.params.id },
      { $unset: { soldToClientId: '' } }
    );

    await Client.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
