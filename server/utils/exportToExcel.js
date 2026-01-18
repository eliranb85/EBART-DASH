const mongoose = require('mongoose');
const XLSX = require('xlsx');
const Artwork = require('../models/Artwork');
require('dotenv').config();

async function exportArtworksToExcel() {
  await mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true
  });

  const artworks = await Artwork.find().lean();

  const formatted = artworks.map(art => ({
    ID: art.wpId,
    Title: art.title,
    Price: art.price,
    Currency: art.currency,
    SaleStatus: art.saleStatus,
    Year: art.year,
    Height: art.height,
    Width: art.width,
    Unit: art.unit,
    InventoryNumber: art.inventory,
    Location: art.location,
    Status: art.status,
    CreatedAt: art.createdAt,
    UpdatedAt: art.updatedAt
  }));

  const ws = XLSX.utils.json_to_sheet(formatted);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Artworks");

  const filePath = './artworks_export.xlsx';
  XLSX.writeFile(wb, filePath);
  console.log(`📦 ייצוא הושלם: ${filePath}`);

  mongoose.disconnect();
}

exportArtworksToExcel();
