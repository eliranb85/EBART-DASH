const fetchArtworks = require('../services/fetchWordpressArtworks');
const Artwork = require('../models/Artwork');

// שליפת התמונה הראשית (featured image)
function extractFeaturedImage(item) {
  return item._embedded?.['wp:featuredmedia']?.[0]?.source_url || null;
}

// שליפת ALT Text של התמונה
function extractAltText(item) {
  const featuredMedia = item._embedded?.['wp:featuredmedia']?.[0];
  if (featuredMedia && featuredMedia.alt_text) {
    return featuredMedia.alt_text;
  }
  // נסה גם דרך meta של התמונה
  if (featuredMedia && featuredMedia.meta && featuredMedia.meta._wp_attachment_image_alt) {
    return featuredMedia.meta._wp_attachment_image_alt;
  }
  return '';
}

// שליפת טקסונומיות (קטגוריות או מדיומים)
function extractTaxonomy(item, taxonomy) {
  const terms = item._embedded?.['wp:term']?.flat() || [];
  return terms
    .filter(term => term.taxonomy === taxonomy)
    .map(term => ({ id: term.id, name: term.name, slug: term.slug }));
}

async function syncArtworks(token) {
  if (!token) {
    throw new Error('JWT Token is required for WordPress sync');
  }

  let artworks;
  try {
    artworks = await fetchArtworks(token);
  } catch (error) {
    if (error.response?.data?.code === 'jwt_auth_bad_config') {
      throw new Error('JWT is not configured properly in WordPress. Please check your WordPress JWT plugin settings or generate a new token.');
    }
    if (error.response?.status === 401 || error.response?.status === 403) {
      throw new Error('Invalid or expired JWT token. Please update WP_JWT_TOKEN in your .env file.');
    }
    throw error;
  }
  
  if (!artworks || artworks.length === 0) {
    console.log('⚠️ No artworks found in WordPress');
    return { success: true, synced: 0, updated: 0, inserted: 0, errors: 0 };
  }

  let updated = 0;
  let inserted = 0;
  let errors = 0;

  // הדפסת מידע על המבנה של האובייקטים
  if (artworks.length > 0) {
    console.log('\n📦 ===== Processing Artworks =====');
    console.log('📊 Total artworks to process:', artworks.length);
    const sampleArt = artworks[0];
    console.log('\n🔍 Sample artwork structure:');
    console.log('  - wpId:', sampleArt.id);
    console.log('  - title type:', typeof sampleArt.title);
    console.log('  - title.rendered:', sampleArt.title?.rendered || sampleArt.title);
    console.log('  - excerpt type:', typeof sampleArt.excerpt);
    console.log('  - excerpt.rendered:', sampleArt.excerpt?.rendered || sampleArt.excerpt);
    console.log('  - meta fields:', Object.keys(sampleArt.meta || {}));
    if (sampleArt.meta) {
      console.log('    - All meta fields:', Object.keys(sampleArt.meta));
      // הדפסת כל ה-meta fields החשובים (לפי התוסף PHP)
      const importantMetaFields = [
        '_artwork_artist_name', '_artwork_artist_name_he',
        '_artwork_year', '_artwork_year_he',
        '_artwork_inventory_number', '_artwork_inventory_number_he',
        '_artwork_width', '_artwork_height', '_artwork_dimensions_unit',
        '_artwork_price', '_artwork_price_ils', '_artwork_currency',
        '_artwork_is_sold', '_artwork_location_he',
        '_artwork_medium', '_artwork_description', '_artwork_description_he',
        '_artwork_quote', '_artwork_cta', '_artwork_cta_2', '_artwork_order',
        'rank_math_title', 'rank_math_description', 'rank_math_focus_keyword'
      ];
      console.log('    - Important meta fields:');
      importantMetaFields.forEach(field => {
        if (sampleArt.meta[field] !== undefined) {
          const value = sampleArt.meta[field];
          const displayValue = typeof value === 'string' && value.length > 100 
            ? value.substring(0, 100) + '...' 
            : value;
          console.log(`      ${field}: ${displayValue} (type: ${typeof value})`);
        } else {
          console.log(`      ${field}: NOT FOUND`);
        }
      });
      
      // הדפסה מיוחדת למחיר בשקלים
      console.log('\n    ===== _artwork_price_ils VALUE DEBUG =====');
      console.log(`    Direct access - meta._artwork_price_ils:`, sampleArt.meta?._artwork_price_ils);
      console.log(`    Type:`, typeof sampleArt.meta?._artwork_price_ils);
      console.log(`    Is undefined:`, sampleArt.meta?._artwork_price_ils === undefined);
      console.log(`    Is null:`, sampleArt.meta?._artwork_price_ils === null);
      console.log(`    Value (stringified):`, JSON.stringify(sampleArt.meta?._artwork_price_ils));
      
      // בדיקה אם השדה קיים אבל עם ערך אחר
      if (sampleArt.meta) {
        const priceIlsKey = Object.keys(sampleArt.meta).find(k => 
          k.toLowerCase().includes('price') && k.toLowerCase().includes('ils')
        );
        if (priceIlsKey) {
          console.log(`    Found similar key: ${priceIlsKey} = ${sampleArt.meta[priceIlsKey]}`);
        } else {
          console.log(`    No key found containing both 'price' and 'ils'`);
        }
      }
      
      console.log(`    ============================================\n`);
      
      console.log('\n    - Price ILS Debug (all locations):');
      console.log(`      meta._artwork_price_ils: ${sampleArt.meta?._artwork_price_ils} (${typeof sampleArt.meta?._artwork_price_ils})`);
      console.log(`      meta.artwork_price_ils: ${sampleArt.meta?.artwork_price_ils} (${typeof sampleArt.meta?.artwork_price_ils})`);
      console.log(`      acf.price_ils: ${sampleArt.acf?.price_ils} (${typeof sampleArt.acf?.price_ils})`);
      console.log(`      acf._artwork_price_ils: ${sampleArt.acf?._artwork_price_ils} (${typeof sampleArt.acf?._artwork_price_ils})`);
      console.log(`      acf.artwork_price_ils: ${sampleArt.acf?.artwork_price_ils} (${typeof sampleArt.acf?.artwork_price_ils})`);
      console.log(`      All meta keys containing 'price': ${Object.keys(sampleArt.meta || {}).filter(k => k.toLowerCase().includes('price')).join(', ')}`);
      console.log(`      All meta keys containing 'ils': ${Object.keys(sampleArt.meta || {}).filter(k => k.toLowerCase().includes('ils')).join(', ')}`);
      
      // הדפסת כל המפתחות ב-meta שמכילים price או ils
      const priceRelatedKeys = Object.keys(sampleArt.meta || {}).filter(k => 
        k.toLowerCase().includes('price') || k.toLowerCase().includes('ils')
      );
      if (priceRelatedKeys.length > 0) {
        console.log('\n    - All price/ILS related meta fields:');
        priceRelatedKeys.forEach(key => {
          console.log(`      ${key}: ${sampleArt.meta[key]} (${typeof sampleArt.meta[key]})`);
        });
      }
      
      // הדפסת כל המפתחות ב-meta (למצוא את השם האמיתי)
      console.log('\n    - ALL META KEYS (to find price_ils):');
      const allMetaKeys = Object.keys(sampleArt.meta || {});
      allMetaKeys.forEach(key => {
        const value = sampleArt.meta[key];
        const displayValue = typeof value === 'string' && value.length > 50 
          ? value.substring(0, 50) + '...' 
          : value;
        console.log(`      ${key}: ${displayValue}`);
      });
      
      // הדפסת כל המפתחות ב-ACF
      if (sampleArt.acf) {
        console.log('\n    - ALL ACF KEYS (to find price_ils):');
        const allAcfKeys = Object.keys(sampleArt.acf);
        allAcfKeys.forEach(key => {
          const value = sampleArt.acf[key];
          const displayValue = typeof value === 'string' && value.length > 50 
            ? value.substring(0, 50) + '...' 
            : value;
          console.log(`      ${key}: ${displayValue}`);
        });
      }
    }
    console.log('  - acf fields:', sampleArt.acf ? Object.keys(sampleArt.acf) : 'none');
    if (sampleArt.acf) {
      console.log('    - ACF keys:', Object.keys(sampleArt.acf));
    }
    console.log('  - _embedded:', sampleArt._embedded ? 'exists' : 'missing');
    if (sampleArt._embedded) {
      console.log('    - wp:featuredmedia:', sampleArt._embedded['wp:featuredmedia'] ? 'exists' : 'missing');
      console.log('    - wp:term:', sampleArt._embedded['wp:term'] ? 'exists' : 'missing');
    }
    console.log('====================================\n');
  }

  for (const art of artworks) {
    try {
      // טיפול ב-excerpt - יכול להיות string או object עם rendered
      const excerptText = typeof art.excerpt === 'string' 
        ? art.excerpt 
        : (art.excerpt?.rendered || '');

      // איסוף כל ה-meta fields
      const meta = art.meta || {};
      const acf = art.acf || {};
      
      // הדפסה מפורטת של _artwork_price_ils רק ליצירה הראשונה
      if (art.id === artworks[0].id) {
        console.log('\n🔍 ===== Checking _artwork_price_ils for artwork ID:', art.id, '=====');
        console.log('meta object exists:', !!meta);
        console.log('meta keys count:', Object.keys(meta).length);
        console.log('Looking for _artwork_price_ils in meta:', '_artwork_price_ils' in meta);
        console.log('Value of meta._artwork_price_ils:', meta._artwork_price_ils);
        console.log('Type:', typeof meta._artwork_price_ils);
        console.log('All meta keys:', Object.keys(meta));
        console.log('================================================\n');
      }
      
      // שמירת כל ה-meta fields במקרה שיש שדות נוספים שלא מופיעים בקוד
      const allMetaFields = {};
      if (meta && typeof meta === 'object') {
        Object.keys(meta).forEach(key => {
          allMetaFields[key] = meta[key];
        });
      }

      // טיפול בתוכן - יכול להיות string או object עם rendered
      const contentText = typeof art.content === 'string' 
        ? art.content 
        : (art.content?.rendered || '');

      // ה-custom endpoint מחזיר את השדות ישירות (לא דרך meta)
      // אבל גם שומר את meta עם כל השדות המקוריים
      // נשתמש בשדות הישירים אם הם קיימים, אחרת נשתמש ב-meta
      
      // שמירת כל הנתונים מהאובייקט
      const artworkData = {
        // שדות בסיסיים WordPress
        wpId: art.id,
        title: art.title || '',
        content: contentText,
        excerpt: excerptText,
        slug: art.slug || '',
        date: art.date ? new Date(art.date) : new Date(),
        modified: art.modified ? new Date(art.modified) : null,
        status: art.status || 'publish',
        // ה-custom endpoint מחזיר thumbnail object
        imageUrl: art.thumbnail?.full || art.thumbnail?.large || art.thumbnail?.medium || art.thumbnail?.url || extractFeaturedImage(art) || '',
        featuredMedia: art.featured_media || null,
        author: art.author || null,
        link: art.link || '',
        format: art.format || 'standard',
        
        // Taxonomies - ה-custom endpoint מחזיר categories ו-mediums כמערכים של אובייקטים
        categories: art.categories ? art.categories.map(c => typeof c === 'object' ? c.name : c) : extractTaxonomy(art, 'artwork_category').map(c => c.name),
        mediums: art.mediums ? art.mediums.map(m => typeof m === 'object' ? m.name : m) : extractTaxonomy(art, 'artwork_medium').map(m => m.name),
        
        // ACF fields - כל השדות מ-ACF
        acf: acf,
        
        // שמירת כל ה-meta fields
        allMetaFields: allMetaFields,
        
        // Meta Fields - שדות בסיסיים
        // ה-custom endpoint מחזיר את השדות ישירות, אבל גם ב-meta
        artistName: art.artist_name || meta._artwork_artist_name || acf.artist_name || acf._artwork_artist_name || '',
        year: art.year || meta._artwork_year || acf.year || acf._artwork_year || '',
        inventory: art.inventory_number || meta._artwork_inventory_number || acf.inventory_number || acf._artwork_inventory_number || '',
        width: String(art.width || meta._artwork_width || acf.width || acf._artwork_width || ''),
        height: String(art.height || meta._artwork_height || acf.height || acf._artwork_height || ''),
        unit: art.dimensions_unit || meta._artwork_dimensions_unit || acf.dimensions_unit || acf._artwork_dimensions_unit || 'cm',
        price: parseFloat(art.price || meta._artwork_price || acf.price || acf._artwork_price || 0),
        currency: art.currency || meta._artwork_currency || acf.currency || acf._artwork_currency || 'USD',
        saleStatus: (art.is_sold === true || art.is_sold === '1' || meta._artwork_is_sold === '1' || acf.is_sold === '1' || acf._artwork_is_sold === '1') ? 'נמכר' : 'זמין למכירה',
        location: art.location || meta._artwork_location || acf.location || acf._artwork_location || '',
        medium: art.medium || meta._artwork_medium || acf.medium || acf._artwork_medium || '',
        description: art.description || meta._artwork_description || acf.description || acf._artwork_description || '',
        quote: art.quote || meta._artwork_quote || acf.quote || acf._artwork_quote || '',
        cta: art.cta || meta._artwork_cta || acf.cta || acf._artwork_cta || '',
        cta2: art.cta_2 || meta._artwork_cta_2 || acf.cta_2 || acf._artwork_cta_2 || '',
        order: parseInt(art.order || meta._artwork_order || acf.order || acf._artwork_order || 0, 10),
        
        // שדות עברית
        artistNameHe: art.artist_name_he || meta._artwork_artist_name_he || acf.artist_name_he || acf._artwork_artist_name_he || '',
        yearHe: art.year_he || meta._artwork_year_he || acf.year_he || acf._artwork_year_he || '',
        priceIls: (() => {
          // ה-custom endpoint מחזיר price_ils ישירות
          const priceIlsValue = art.price_ils || 
                               meta._artwork_price_ils || 
                               meta.artwork_price_ils ||
                               acf.price_ils || 
                               acf._artwork_price_ils || 
                               acf.artwork_price_ils ||
                               meta.price_ils ||
                               '';
          
          // אם זה string ריק או null, החזר 0
          if (!priceIlsValue || priceIlsValue === '' || priceIlsValue === null) {
            return 0;
          }
          
          // המרה למספר
          const parsed = parseFloat(priceIlsValue);
          return isNaN(parsed) ? 0 : parsed;
        })(),
        locationHe: art.location_he || meta._artwork_location_he || acf.location_he || acf._artwork_location_he || '',
        descriptionHe: art.description_he || meta._artwork_description_he || acf.description_he || acf._artwork_description_he || '',
        inventoryHe: art.inventory_number_he || meta._artwork_inventory_number_he || acf.inventory_number_he || acf._artwork_inventory_number_he || '',
        
        // Rank Math SEO fields (נשמרים ישירות ב-meta, לא ב-_artwork_*)
        rankMathTitle: meta.rank_math_title || '',
        rankMathDescription: meta.rank_math_description || '',
        rankMathFocusKeyword: meta.rank_math_focus_keyword || '',
        
        // ALT Text של התמונה - ה-custom endpoint מחזיר את זה ב-thumbnail.alt
        altText: art.thumbnail?.alt || extractAltText(art) || '',
        
        // שדות ישנים (לשמירת תאימות)
        notes: meta._artwork_notes || acf.notes || acf._artwork_notes || ''
      };

      const result = await Artwork.updateOne(
        { wpId: art.id },
        artworkData,
        { upsert: true }
      );

      if (result.matchedCount > 0) {
        updated++;
        console.log(`🔁 Updated: ${art.title?.rendered || art.title || `ID ${art.id}`}`);
      } else {
        inserted++;
        console.log(`🆕 Inserted: ${art.title?.rendered || art.title || `ID ${art.id}`}`);
      }
    } catch (err) {
      errors++;
      console.error(`❌ Failed to sync artwork ID ${art.id}:`, err.message);
    }
  }

  const summary = {
    success: true,
    synced: artworks.length,
    updated,
    inserted,
    errors
  };

  console.log(`\n✅ Sync completed: ${summary.synced} total, ${summary.inserted} inserted, ${summary.updated} updated, ${summary.errors} errors`);
  return summary;
}

module.exports = syncArtworks;
