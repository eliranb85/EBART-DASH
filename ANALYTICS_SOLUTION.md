# 🔧 פתרון בעיית Analytics - נתונים לא תואמים

## 🚨 הבעיה
הנתונים מטאב הניתוח לא תואמים את האתר כי:
1. הפלאגין `gallery-analytics` לא מותקן ב-WordPress
2. אין tracking של צפיות באתר
3. ה-API endpoint לא מחזיר נתונים אמיתיים

## ✅ פתרונות

### **פתרון 1: התקן פלאגין WordPress (מומלץ)**

#### שלב 1: צור פלאגין מותאם אישית
צור קובץ חדש ב-WordPress: `wp-content/plugins/gallery-analytics/gallery-analytics.php`

```php
<?php
/**
 * Plugin Name: Gallery Analytics
 * Description: מעקב אחרי צפיות ושיתופים של יצירות אמנות
 * Version: 1.0
 * Author: EB Art
 */

// יצירת טבלה במסד הנתונים
function gallery_analytics_install() {
    global $wpdb;
    $table_name = $wpdb->prefix . 'gallery_analytics';
    
    $charset_collate = $wpdb->get_charset_collate();
    
    $sql = "CREATE TABLE $table_name (
        id mediumint(9) NOT NULL AUTO_INCREMENT,
        artwork_id bigint(20) NOT NULL,
        event_type varchar(50) NOT NULL,
        view_time int DEFAULT 0,
        user_ip varchar(100),
        user_agent text,
        created_at datetime DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY  (id),
        KEY artwork_id (artwork_id),
        KEY event_type (event_type),
        KEY created_at (created_at)
    ) $charset_collate;";
    
    require_once(ABSPATH . 'wp-admin/includes/upgrade.php');
    dbDelta($sql);
}
register_activation_hook(__FILE__, 'gallery_analytics_install');

// רישום צפייה
add_action('wp_footer', function() {
    if (is_singular('artworks')) { // התאם לסוג הפוסט שלך
        global $post;
        ?>
        <script>
        (function() {
            let startTime = Date.now();
            let artworkId = <?php echo $post->ID; ?>;
            
            // שלח נתוני צפייה כשעוזבים את העמוד
            window.addEventListener('beforeunload', function() {
                let viewTime = Math.floor((Date.now() - startTime) / 1000);
                
                navigator.sendBeacon(
                    '<?php echo admin_url('admin-ajax.php'); ?>',
                    new URLSearchParams({
                        action: 'track_artwork_view',
                        artwork_id: artworkId,
                        view_time: viewTime
                    })
                );
            });
        })();
        </script>
        <?php
    }
});

// AJAX handler לשמירת צפייה
add_action('wp_ajax_nopriv_track_artwork_view', 'track_artwork_view');
add_action('wp_ajax_track_artwork_view', 'track_artwork_view');

function track_artwork_view() {
    global $wpdb;
    $table_name = $wpdb->prefix . 'gallery_analytics';
    
    $artwork_id = intval($_POST['artwork_id']);
    $view_time = intval($_POST['view_time']);
    
    $wpdb->insert(
        $table_name,
        array(
            'artwork_id' => $artwork_id,
            'event_type' => 'view',
            'view_time' => $view_time,
            'user_ip' => $_SERVER['REMOTE_ADDR'],
            'user_agent' => $_SERVER['HTTP_USER_AGENT']
        )
    );
    
    wp_die();
}

// REST API endpoints
add_action('rest_api_init', function() {
    // סטטיסטיקות כלליות
    register_rest_route('gallery-analytics/v1', '/stats', array(
        'methods' => 'GET',
        'callback' => 'get_general_stats',
        'permission_callback' => function() {
            return current_user_can('edit_posts');
        }
    ));
    
    // יצירות הכי נצפות
    register_rest_route('gallery-analytics/v1', '/top/view-time', array(
        'methods' => 'GET',
        'callback' => 'get_top_artworks',
        'permission_callback' => function() {
            return current_user_can('edit_posts');
        }
    ));
    
    // נתוני יצירה ספציפית
    register_rest_route('gallery-analytics/v1', '/artwork/(?P<id>\d+)', array(
        'methods' => 'GET',
        'callback' => 'get_artwork_stats',
        'permission_callback' => function() {
            return current_user_can('edit_posts');
        }
    ));
    
    // זמן צפייה
    register_rest_route('gallery-analytics/v1', '/view-time', array(
        'methods' => 'GET',
        'callback' => 'get_view_time_data',
        'permission_callback' => function() {
            return current_user_can('edit_posts');
        }
    ));
    
    // שיתופים
    register_rest_route('gallery-analytics/v1', '/shares', array(
        'methods' => 'GET',
        'callback' => 'get_shares_data',
        'permission_callback' => function() {
            return current_user_can('edit_posts');
        }
    ));
});

function get_general_stats($request) {
    global $wpdb;
    $table_name = $wpdb->prefix . 'gallery_analytics';
    
    $total_views = $wpdb->get_var("
        SELECT COUNT(*) FROM $table_name WHERE event_type = 'view'
    ");
    
    $total_view_time = $wpdb->get_var("
        SELECT SUM(view_time) FROM $table_name WHERE event_type = 'view'
    ");
    
    $unique_artworks = $wpdb->get_var("
        SELECT COUNT(DISTINCT artwork_id) FROM $table_name
    ");
    
    $avg_view_time = $total_views > 0 ? round($total_view_time / $total_views, 2) : 0;
    
    return array(
        'total_views' => (int) $total_views,
        'total_view_time' => (int) $total_view_time,
        'unique_artworks' => (int) $unique_artworks,
        'average_view_time' => $avg_view_time
    );
}

function get_top_artworks($request) {
    global $wpdb;
    $table_name = $wpdb->prefix . 'gallery_analytics';
    
    $limit = $request->get_param('limit') ?: 10;
    
    $results = $wpdb->get_results($wpdb->prepare("
        SELECT 
            artwork_id,
            COUNT(*) as views,
            SUM(view_time) as total_time,
            AVG(view_time) as avg_time
        FROM $table_name
        WHERE event_type = 'view'
        GROUP BY artwork_id
        ORDER BY views DESC
        LIMIT %d
    ", $limit));
    
    // הוסף כותרות יצירות
    foreach ($results as &$row) {
        $post = get_post($row->artwork_id);
        $row->artwork_title = $post ? $post->post_title : 'Unknown';
    }
    
    return $results;
}

function get_artwork_stats($request) {
    global $wpdb;
    $table_name = $wpdb->prefix . 'gallery_analytics';
    
    $artwork_id = $request['id'];
    
    $stats = $wpdb->get_row($wpdb->prepare("
        SELECT 
            COUNT(*) as total_views,
            SUM(view_time) as total_view_time,
            AVG(view_time) as average_view_time,
            MAX(created_at) as last_viewed
        FROM $table_name
        WHERE artwork_id = %d AND event_type = 'view'
    ", $artwork_id), ARRAY_A);
    
    $post = get_post($artwork_id);
    $stats['artwork_title'] = $post ? $post->post_title : 'Unknown';
    $stats['artwork_id'] = (int) $artwork_id;
    
    return $stats;
}

function get_view_time_data($request) {
    global $wpdb;
    $table_name = $wpdb->prefix . 'gallery_analytics';
    
    $date_from = $request->get_param('date_from');
    $date_to = $request->get_param('date_to');
    
    $where = "WHERE event_type = 'view'";
    if ($date_from) {
        $where .= $wpdb->prepare(" AND created_at >= %s", $date_from);
    }
    if ($date_to) {
        $where .= $wpdb->prepare(" AND created_at <= %s", $date_to);
    }
    
    $results = $wpdb->get_results("
        SELECT 
            artwork_id,
            DATE(created_at) as date,
            COUNT(*) as views,
            SUM(view_time) as total_view_time
        FROM $table_name
        $where
        GROUP BY artwork_id, DATE(created_at)
        ORDER BY date DESC
    ");
    
    return $results;
}

function get_shares_data($request) {
    global $wpdb;
    $table_name = $wpdb->prefix . 'gallery_analytics';
    
    $platform = $request->get_param('platform');
    
    // כרגע מחזיר נתונים דמה - צריך לממש tracking של שיתופים
    return array(
        'total_shares' => 0,
        'facebook' => 0,
        'twitter' => 0,
        'linkedin' => 0,
        'whatsapp' => 0
    );
}
?>
```

#### שלב 2: הפעל את הפלאגין
1. העלה את הקובץ ל-WordPress
2. היכנס לדשבורד WordPress → פלאגינים
3. הפעל את "Gallery Analytics"

---

### **פתרון 2: שמור נתונים ישירות במערכת (מהיר)**

במקום להסתמך על WordPress, תעקוב אחרי הנתונים ישירות מהדשבורד.

#### שלב 1: צור route חדש בשרת
צור קובץ חדש: `server/routes/local-analytics.js`

```javascript
const express = require('express');
const router = express.Router();
const Analytics = require('../models/Analytics');
const Artwork = require('../models/Artwork');

// POST - רישום צפייה ביצירה
router.post('/track/view', async (req, res) => {
  try {
    const { artworkId, viewTime } = req.body;
    
    await Analytics.create({
      dataType: 'view-time',
      viewTime: {
        artworkId: parseInt(artworkId),
        viewTime: viewTime || 0,
        views: 1,
        date: new Date()
      },
      rawData: { artworkId, viewTime }
    });
    
    res.json({ success: true });
  } catch (err) {
    console.error('שגיאה ברישום צפייה:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET - סטטיסטיקות מהמערכת המקומית
router.get('/stats', async (req, res) => {
  try {
    const totalViews = await Analytics.countDocuments({ 
      dataType: 'view-time' 
    });
    
    const viewTimeData = await Analytics.aggregate([
      { $match: { dataType: 'view-time' } },
      {
        $group: {
          _id: null,
          total_view_time: { $sum: '$viewTime.viewTime' },
          total_views: { $sum: '$viewTime.views' }
        }
      }
    ]);
    
    const stats = viewTimeData[0] || { total_view_time: 0, total_views: 0 };
    
    res.json({
      total_views: stats.total_views,
      total_view_time: stats.total_view_time,
      average_view_time: stats.total_views > 0 
        ? stats.total_view_time / stats.total_views 
        : 0
    });
  } catch (err) {
    console.error('שגיאה בשליפת סטטיסטיקות:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET - יצירות הכי נצפות
router.get('/top/view-time', async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;
    
    const topArtworks = await Analytics.aggregate([
      { $match: { dataType: 'view-time' } },
      {
        $group: {
          _id: '$viewTime.artworkId',
          views: { $sum: '$viewTime.views' },
          total_time: { $sum: '$viewTime.viewTime' },
          avg_time: { $avg: '$viewTime.viewTime' }
        }
      },
      { $sort: { views: -1 } },
      { $limit: limit }
    ]);
    
    // הוסף מידע על היצירות
    for (let artwork of topArtworks) {
      const artworkData = await Artwork.findOne({ 
        _id: artwork._id 
      });
      artwork.artwork_title = artworkData?.title || 'Unknown';
      artwork.artwork_id = artwork._id;
    }
    
    res.json(topArtworks);
  } catch (err) {
    console.error('שגיאה בשליפת יצירות נצפות:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
```

#### שלב 2: רשום את ה-route בשרת
עדכן `server/server.js`:

```javascript
const localAnalyticsRoute = require('./routes/local-analytics');
app.use('/api/local-analytics', localAnalyticsRoute);
```

#### שלב 3: עדכן את הקומפוננט להשתמש בנתונים המקומיים
עדכן `AnalyticsDashboard.js`:

```javascript
// במקום:
const API_BASE = 'http://localhost:5000';
const response = await axios.get(`${API_BASE}/api/analytics/stats`);

// השתמש ב:
const response = await axios.get(`${API_BASE}/api/local-analytics/stats`);
```

---

## 🎯 המלצה

**אני ממליץ על פתרון 2 (נתונים מקומיים)** כי:
1. ✅ יותר מהיר ליישום
2. ✅ לא תלוי ב-WordPress
3. ✅ שליטה מלאה על הנתונים
4. ✅ עובד מיידית

אם אתה רוצה, אני יכול ליישם את זה עבורך עכשיו!
