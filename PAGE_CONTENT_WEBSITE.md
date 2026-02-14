# הצגת תוכן הדף באתר

התוכן שאתה מנהל בטאב **"תוכן דף באתר"** נשמר ב-API. כדי שיופיע באתר (וורדפרס או אחר), צריך לקרוא ל-API ולהציג את השדות בדף.

---

## כתובת ה-API

```
GET https://[כתובת-השרת-שלך]/api/page-content/main
```

- **פיתוח:** אם השרת רץ אצלך במחשב, למשל: `http://localhost:5000/api/page-content/main`
- **ייצור:** החלף ב-URL של שרת ה-Node.js שלך (למשל `https://api.ebartocp.com` אם הגדרת כזה).

**דוגמת תשובה (JSON):**
```json
{
  "pageId": "main",
  "title": "ברוכים הבאים",
  "text": "טקסט התוכן כאן...",
  "imageUrl": "https://example.com/image.jpg",
  "buttonLabel": "לכניסה לגלריה",
  "buttonLink": "https://example.com/gallery"
}
```

---

## אופציה 1: וורדפרס – קוד PHP (Shortcode)

זה עובד מהשרת של וורדפרס (אין בעיית CORS). מוסיפים את הקוד לפונקציות של התבנית (Theme) או ל-Plugin.

### שלב 1: הוספת Shortcode

ב-**מראה → עורך קובצי תבנית → functions.php** (או ב-Plugin מותאם), הוסף:

```php
<?php
// Shortcode: [ebart_page_content]
function ebart_page_content_shortcode() {
    $api_url = 'https://YOUR_SERVER_URL/api/page-content/main'; // החלף לכתובת השרת האמיתית
    $response = wp_remote_get( $api_url, array( 'timeout' => 10 ) );

    if ( is_wp_error( $response ) || wp_remote_retrieve_response_code( $response ) !== 200 ) {
        return '';
    }

    $body = wp_remote_retrieve_body( $response );
    $data = json_decode( $body, true );
    if ( ! $data ) {
        return '';
    }

    $title   = esc_html( $data['title'] ?? '' );
    $text    = wp_kses_post( $data['text'] ?? '' );
    $image   = esc_url( $data['imageUrl'] ?? '' );
    $btn_txt = esc_html( $data['buttonLabel'] ?? '' );
    $btn_url = esc_url( $data['buttonLink'] ?? '#' );

    ob_start();
    ?>
    <div class="ebart-page-content">
        <?php if ( $image ) : ?>
            <div class="ebart-page-content__image">
                <img src="<?php echo $image; ?>" alt="<?php echo esc_attr( $title ); ?>" loading="lazy" />
            </div>
        <?php endif; ?>
        <?php if ( $title ) : ?>
            <h2 class="ebart-page-content__title"><?php echo $title; ?></h2>
        <?php endif; ?>
        <?php if ( $text ) : ?>
            <div class="ebart-page-content__text"><?php echo $text; ?></div>
        <?php endif; ?>
        <?php if ( $btn_txt ) : ?>
            <a href="<?php echo $btn_url; ?>" class="ebart-page-content__button"><?php echo $btn_txt; ?></a>
        <?php endif; ?>
    </div>
    <?php
    return ob_get_clean();
}
add_shortcode( 'ebart_page_content', 'ebart_page_content_shortcode' );
```

### שלב 2: שימוש בדף

- ערוך דף בוורדפרס (או עמוד בית).
- הוסף בלוק **"Shortcode"** (או "HTML") והכנס:
  ```
  [ebart_page_content]
  ```
- שמור ופרסם – התוכן יוצג במקום ה-Shortcode.

### שלב 3: עיצוב (אופציונלי)

ב-**מראה → התאמה → CSS נוסף** (או בקובץ ה-CSS של התבנית) אפשר להוסיף:

```css
.ebart-page-content { max-width: 800px; margin: 0 auto; }
.ebart-page-content__image { margin-bottom: 1rem; }
.ebart-page-content__image img { width: 100%; height: auto; border-radius: 8px; }
.ebart-page-content__title { margin: 0 0 1rem 0; }
.ebart-page-content__text { margin-bottom: 1rem; line-height: 1.6; }
.ebart-page-content__button {
  display: inline-block;
  padding: 0.75rem 1.5rem;
  background: #8B6F47;
  color: #fff;
  text-decoration: none;
  border-radius: 8px;
  font-weight: 500;
}
.ebart-page-content__button:hover { opacity: 0.9; }
```

---

## אופציה 2: JavaScript בדף (כל אתר)

אם אתה מוסיף קוד JS לדף (וורדפרס – בלוק HTML/קוד, או דף סטטי):

1. **השרת חייב להיות נגיש מהדפדפן** (אותו דומיין או עם CORS – האתר ebartocp.com כבר מורשה).
2. החלף את `YOUR_API_BASE` בכתובת האמיתית של ה-API (כולל פורט אם יש).

```html
<div id="ebart-page-content">טוען...</div>

<script>
(function() {
  var apiBase = 'https://YOUR_API_BASE'; // למשל https://api.ebartocp.com או http://localhost:5000
  var container = document.getElementById('ebart-page-content');

  fetch(apiBase + '/api/page-content/main')
    .then(function(res) { return res.ok ? res.json() : Promise.reject(); })
    .then(function(data) {
      var html = '';
      if (data.imageUrl) {
        html += '<div class="ebart-page-content__image"><img src="' + data.imageUrl + '" alt="" loading="lazy" /></div>';
      }
      if (data.title) {
        html += '<h2 class="ebart-page-content__title">' + data.title + '</h2>';
      }
      if (data.text) {
        html += '<div class="ebart-page-content__text">' + data.text.replace(/\n/g, '<br>') + '</div>';
      }
      if (data.buttonLabel) {
        html += '<a href="' + (data.buttonLink || '#') + '" class="ebart-page-content__button">' + data.buttonLabel + '</a>';
      }
      container.innerHTML = html || 'אין תוכן להצגה';
    })
    .catch(function() {
      container.innerHTML = 'לא ניתן לטעון את התוכן';
    });
})();
</script>
```

אותו CSS מהאופציה 1 יכול לשמש גם כאן (ה-classים זהים).

---

## סיכום

| מה לעשות | איפה |
|----------|------|
| להחליף `YOUR_SERVER_URL` / `YOUR_API_BASE` | בכתובת האמיתית של שרת ה-Node.js (פורט 5000 או דומיין ייעודי). |
| וורדפרס | Shortcode `[ebart_page_content]` בדף או בעמוד הבית. |
| אתר סטטי / HTML | להדביק את ה-`div` + ה-`script` בדף ולהוסיף את ה-CSS. |

אם השרת רץ רק אצלך במחשב (localhost), האתר באינטרנט לא יוכל לגשת אליו – אז חייבים שהשרת יהיה נגיש ברשת (אירוח/VPS/שרת עם כתובת ציבורית).
