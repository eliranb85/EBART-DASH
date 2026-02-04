<?php
/**
 * גרסת DEBUG פשוטה - לבדיקה בלבד!
 * 
 * הוסף את הקוד הזה ב-functions.php של התבנית שלך
 * או השתמש בזה כפלאגין זמני
 */

// הוסף את זה ל-functions.php:

add_action('wp_footer', 'ebart_simple_debug_tracking', 999);

function ebart_simple_debug_tracking() {
    ?>
    <!-- EB Art Analytics - SIMPLE DEBUG VERSION -->
    <script>
    console.log('🔍 === EB ART DEBUG VERSION LOADED ===');
    console.log('📍 URL נוכחי:', window.location.href);
    console.log('📍 Title:', document.title);
    
    // בדוק אם זה עמוד גלריה
    const currentUrl = window.location.href.toLowerCase(); // המרה לאותיות קטנות!
    const isGalleryPage = currentUrl.includes('gallery') || 
                          currentUrl.includes('גלריה') || 
                          currentUrl.includes('ציורים') ||
                          currentUrl.includes('%d7%92%d7%9c%d7%a8%d7%99') ||
                          currentUrl.includes('גלריית'); // גם עם ת' בסוף
    
    if (isGalleryPage) {
        console.log('✅ זוהה כעמוד גלריה!');
        
        // מצא כפתורים
        const buttons = document.querySelectorAll('a.artwork-view-button, a.artwork-card');
        console.log('📊 נמצאו ' + buttons.length + ' כפתורי יצירות');
        
        if (buttons.length === 0) {
            console.warn('⚠️ לא נמצאו כפתורים! מחפש selectors אחרים...');
            
            // חפש כל קישור שמכיל "gallery-artwork"
            const allLinks = document.querySelectorAll('a[href*="gallery-artwork"]');
            console.log('🔍 נמצאו ' + allLinks.length + ' קישורים ל-gallery-artwork');
            
            if (allLinks.length > 0) {
                console.log('📋 דוגמה לקישור:', allLinks[0].href);
            }
        } else {
            // הצג את כל הכפתורים
            buttons.forEach((btn, i) => {
                console.log(`כפתור #${i + 1}:`, {
                    href: btn.href,
                    text: btn.textContent.trim().substring(0, 50)
                });
            });
        }
    } else {
        console.log('❌ לא זוהה כעמוד גלריה');
    }
    
    // בדוק אם זו יצירה בודדת
    const isSingleArtwork = currentUrl.includes('/gallery-artwork/');
    if (isSingleArtwork) {
        console.log('🎨 זוהה כיצירה בודדת!');
        console.log('📍 URL:', currentUrl);
    }
    
    console.log('🔍 === סיום DEBUG ===');
    </script>
    <?php
}
?>
