<?php
/**
 * Plugin Name: EB Art Analytics Tracker
 * Description: מעקב אחרי צפיות ושיתופים של יצירות אמנות ושליחתם למערכת הניהול
 * Version: 1.0.0
 * Author: EB Art
 * Text Domain: ebart-analytics
 */

// מניעת גישה ישירה
if (!defined('ABSPATH')) {
    exit;
}

class EBArt_Analytics_Tracker {
    
    // ✅ Cloudflare Tunnel URL
    private $api_url = 'https://volvo-stages-wrestling-animation.trycloudflare.com/api/local-analytics';
    
    // ברירות מחדל לזמני שליחה (בשניות)
    private $default_artwork_delay = 60; // דקה
    private $default_gallery_delay = 60; // דקה
    
    public function __construct() {
        // הוסף את ה-tracking script לעמודי יצירות
        add_action('wp_footer', array($this, 'add_tracking_script'));
        
        // הוסף AJAX endpoints
        add_action('wp_ajax_nopriv_track_view', array($this, 'track_view_ajax'));
        add_action('wp_ajax_track_view', array($this, 'track_view_ajax'));
        
        add_action('wp_ajax_nopriv_track_share', array($this, 'track_share_ajax'));
        add_action('wp_ajax_track_share', array($this, 'track_share_ajax'));
        
        add_action('wp_ajax_nopriv_track_gallery_view', array($this, 'track_gallery_view_ajax'));
        add_action('wp_ajax_track_gallery_view', array($this, 'track_gallery_view_ajax'));
        
        add_action('wp_ajax_nopriv_track_gallery_click', array($this, 'track_gallery_click_ajax'));
        add_action('wp_ajax_track_gallery_click', array($this, 'track_gallery_click_ajax'));
        
        // הוסף כפתורי שיתוף
        add_filter('the_content', array($this, 'add_share_buttons'));
        
        // הוסף tracking לעמודי הגלריה (עבור קליקים על "לדף היצירה")
        add_action('wp_footer', array($this, 'add_gallery_tracking_script'), 20);
        
        // הוסף דף הגדרות
        add_action('admin_menu', array($this, 'add_admin_menu'));
        add_action('admin_init', array($this, 'register_settings'));
        
        // הוסף AJAX handler לניהול לינקים
        add_action('wp_ajax_save_useful_link', array($this, 'save_useful_link_ajax'));
        add_action('wp_ajax_delete_useful_link', array($this, 'delete_useful_link_ajax'));
    }
    
    /**
     * הוספת דף הגדרות לתפריט WordPress
     */
    public function add_admin_menu() {
        add_options_page(
            'EB Art Analytics - הגדרות',
            'EB Art Analytics',
            'manage_options',
            'ebart-analytics-settings',
            array($this, 'settings_page')
        );
        
        // הוספת דף לינקים שימושיים
        add_menu_page(
            'לינקים שימושיים',
            '🔗 לינקים שימושיים',
            'manage_options',
            'ebart-useful-links',
            array($this, 'useful_links_page'),
            'dashicons-admin-links',
            30
        );
    }
    
    /**
     * רישום הגדרות
     */
    public function register_settings() {
        register_setting('ebart_analytics_settings', 'ebart_artwork_delay');
        register_setting('ebart_analytics_settings', 'ebart_gallery_delay');
        
        add_settings_section(
            'ebart_analytics_timing',
            'הגדרות זמני מעקב',
            array($this, 'settings_section_callback'),
            'ebart-analytics-settings'
        );
        
        add_settings_field(
            'ebart_artwork_delay',
            'זמן המתנה בדף יצירה (שניות)',
            array($this, 'artwork_delay_callback'),
            'ebart-analytics-settings',
            'ebart_analytics_timing'
        );
        
        add_settings_field(
            'ebart_gallery_delay',
            'זמן המתנה בגלריה (שניות)',
            array($this, 'gallery_delay_callback'),
            'ebart-analytics-settings',
            'ebart_analytics_timing'
        );
    }
    
    /**
     * תיאור סקציית הגדרות
     */
    public function settings_section_callback() {
        echo '<p>קבע אחרי כמה זמן (בשניות) יישלחו נתוני הצפייה לשרת.</p>';
        echo '<p><strong>הערה:</strong> נתונים נשלחים גם כשהמשתמש עוזב את הדף, ללא קשר לזמן שנקבע כאן.</p>';
    }
    
    /**
     * שדה הגדרה לדף יצירה
     */
    public function artwork_delay_callback() {
        $value = get_option('ebart_artwork_delay', $this->default_artwork_delay);
        echo '<input type="number" name="ebart_artwork_delay" value="' . esc_attr($value) . '" min="10" max="600" step="10" />';
        echo '<p class="description">כמה שניות למתון לפני שליחת נתוני צפייה בדף יצירה (ברירת מחדל: 60 שניות)</p>';
    }
    
    /**
     * שדה הגדרה לגלריה
     */
    public function gallery_delay_callback() {
        $value = get_option('ebart_gallery_delay', $this->default_gallery_delay);
        echo '<input type="number" name="ebart_gallery_delay" value="' . esc_attr($value) . '" min="10" max="600" step="10" />';
        echo '<p class="description">כמה שניות למתון לפני שליחת נתוני צפייה בגלריה (ברירת מחדל: 60 שניות)</p>';
    }
    
    /**
     * עמוד ההגדרות
     */
    public function settings_page() {
        ?>
        <div class="wrap">
            <h1>⚙️ EB Art Analytics - הגדרות</h1>
            
            <div class="notice notice-info">
                <p><strong>💡 טיפ:</strong> ערכים קטנים יותר (10-30 שניות) ישלחו נתונים מהר יותר, אבל עלולים ליצור יותר בקשות לשרת.</p>
                <p><strong>🔄 עדכון:</strong> הגדרות אלו משפיעות רק על שליחות "גיבוי" - נתונים תמיד נשלחים גם כשהמשתמש עוזב את הדף.</p>
            </div>
            
            <form method="post" action="options.php">
                <?php
                settings_fields('ebart_analytics_settings');
                do_settings_sections('ebart-analytics-settings');
                submit_button('שמור הגדרות');
                ?>
            </form>
            
            <hr>
            
            <h2>📊 מידע נוסף</h2>
            <table class="widefat">
                <tbody>
                    <tr>
                        <td><strong>🔗 URL של השרת:</strong></td>
                        <td><code><?php echo esc_html($this->api_url); ?></code></td>
                    </tr>
                    <tr>
                        <td><strong>⏱️ זמן המתנה נוכחי (יצירה):</strong></td>
                        <td><?php echo get_option('ebart_artwork_delay', $this->default_artwork_delay); ?> שניות</td>
                    </tr>
                    <tr>
                        <td><strong>⏱️ זמן המתנה נוכחי (גלריה):</strong></td>
                        <td><?php echo get_option('ebart_gallery_delay', $this->default_gallery_delay); ?> שניות</td>
                    </tr>
                </tbody>
            </table>
            
            <hr>
            
            <h2>🧪 בדיקת חיבור</h2>
            <p>לחץ על הכפתור כדי לבדוק אם השרת פעיל:</p>
            <button type="button" class="button" id="test-connection">🔍 בדוק חיבור</button>
            <div id="connection-result" style="margin-top: 10px;"></div>
            
            <script>
            document.getElementById('test-connection').addEventListener('click', function() {
                const resultDiv = document.getElementById('connection-result');
                resultDiv.innerHTML = '<p>⏳ בודק חיבור...</p>';
                
                fetch('<?php echo $this->api_url; ?>/stats')
                    .then(response => response.json())
                    .then(data => {
                        resultDiv.innerHTML = '<div class="notice notice-success"><p>✅ חיבור תקין! השרת פעיל ומגיב.</p></div>';
                    })
                    .catch(error => {
                        resultDiv.innerHTML = '<div class="notice notice-error"><p>❌ שגיאת חיבור: ' + error.message + '</p></div>';
                    });
            });
            </script>
        </div>
        <?php
    }
    
    /**
     * פונקציה לקבלת זמן ההמתנה לדף יצירה
     */
    private function get_artwork_delay() {
        return intval(get_option('ebart_artwork_delay', $this->default_artwork_delay)) * 1000; // המר לאלפיות שנייה
    }
    
    /**
     * פונקציה לקבלת זמן ההמתנה לגלריה
     */
    private function get_gallery_delay() {
        return intval(get_option('ebart_gallery_delay', $this->default_gallery_delay)) * 1000; // המר לאלפיות שנייה
    }
    
    /**
     * הוספת סקריפט tracking לעמודי יצירות
     */
    public function add_tracking_script() {
        // ✅ תיקון: בדוק את סוג הפוסט הנכון - gallery_artwork (עם קו תחתון)
        if (!is_singular('gallery_artwork') && !is_singular('artworks') && !is_singular('post')) {
            return;
        }
        
        global $post;
        $artwork_id = $post->ID;
        
        // ✅ תיקון: קבל את שם היצירה ישירות מ-PHP במקום לסמוך רק על JavaScript
        $artwork_title = get_the_title($post->ID);
        
        // אם אין כותרת, נסה לקבל מ-post meta או מהכותרת של הפוסט
        if (empty($artwork_title) || $artwork_title === 'Auto Draft' || $artwork_title === 'יצירה לא ידועה') {
            $artwork_title = $post->post_title;
        }
        
        // אם עדיין אין, נסה מ-meta
        if (empty($artwork_title) || $artwork_title === 'Auto Draft') {
            $artwork_title = get_post_meta($post->ID, '_artwork_title', true);
        }
        
        // אם עדיין אין, השתמש ב-ID
        if (empty($artwork_title)) {
            $artwork_title = 'יצירה #' . $artwork_id;
        }
        
        $artwork_url = get_permalink($post->ID);
        
        ?>
        <script>
        (function() {
            // ✅ תיקון: פונקציה משופרת לחילוץ כותרת היצירה
            function getArtworkTitle() {
                // ✅ קודם כל, נסה את הערך מ-PHP (הכי אמין)
                let title = '<?php echo esc_js($artwork_title); ?>';
                
                // אם יש ערך מ-PHP ואינו "יצירה לא ידועה", השתמש בו
                if (title && title !== 'יצירה לא ידועה' && title !== 'Auto Draft' && title.trim().length > 0) {
                    return title.trim();
                }
                
                // ✅ נסה מספר מקורות ב-DOM לפי סדר עדיפות:
                
                // 1. h1.entry-title (הכי נפוץ ב-WordPress)
                const entryTitle = document.querySelector('h1.entry-title');
                if (entryTitle && entryTitle.textContent && entryTitle.textContent.trim()) {
                    return entryTitle.textContent.trim();
                }
                
                // 2. Elementor heading (h1 או h2)
                const elementorTitle = document.querySelector('h1.elementor-heading-title, h2.elementor-heading-title, .elementor-heading-title');
                if (elementorTitle && elementorTitle.textContent && elementorTitle.textContent.trim()) {
                    return elementorTitle.textContent.trim();
                }
                
                // 3. כל h1 בעמוד
                const h1Title = document.querySelector('h1');
                if (h1Title && h1Title.textContent && h1Title.textContent.trim()) {
                    return h1Title.textContent.trim();
                }
                
                // 4. Title tag (נקי מתווים מיוחדים)
                if (document.title && document.title !== 'יצירה לא ידועה') {
                    title = document.title.split('|')[0].split('–')[0].split('-')[0].trim();
                    if (title && title.length > 0) {
                        return title;
                    }
                }
                
                // 5. מטא תג og:title
                const ogTitle = document.querySelector('meta[property="og:title"]');
                if (ogTitle && ogTitle.content && ogTitle.content.trim()) {
                    return ogTitle.content.trim();
                }
                
                // 6. מטא תג title
                const metaTitle = document.querySelector('meta[name="title"]');
                if (metaTitle && metaTitle.content && metaTitle.content.trim()) {
                    return metaTitle.content.trim();
                }
                
                // 7. נסה למצוא כל כותרת עם class artwork-title
                const artworkTitleEl = document.querySelector('.artwork-title, h3.artwork-title');
                if (artworkTitleEl && artworkTitleEl.textContent && artworkTitleEl.textContent.trim()) {
                    return artworkTitleEl.textContent.trim();
                }
                
                return title || 'יצירה לא ידועה';
            }
            
            // המתן לטעינת DOM (למקרה של Elementor)
            function initTracking() {
                const artworkTitle = getArtworkTitle();
                const artworkId = <?php echo $artwork_id; ?>;
                const artworkUrl = '<?php echo esc_url($artwork_url); ?>';
                const startTime = Date.now();
                const delayTime = <?php echo $this->get_artwork_delay(); ?>; // זמן המתנה מההגדרות
                let viewSent = false;
                
                // פונקציה לשליחת נתוני צפייה
                function sendViewData() {
                    if (viewSent) return;
                    viewSent = true;
                    
                    const viewTime = Math.floor((Date.now() - startTime) / 1000);
                    const finalTitle = getArtworkTitle();
                    
                    // שלח דרך WordPress AJAX
                    fetch('<?php echo admin_url('admin-ajax.php'); ?>', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/x-www-form-urlencoded',
                        },
                        body: new URLSearchParams({
                            action: 'track_view',
                            artwork_id: artworkId,
                            artwork_title: finalTitle,
                            artwork_url: artworkUrl,
                            view_time: viewTime
                        }),
                        keepalive: true
                    }).then(response => response.json())
                      .then(data => {
                          // Success - no logging in production
                      })
                      .catch(err => {
                          // Error - silent fail in production
                      });
                }
                
                // שלח נתונים כשעוזבים את העמוד
                window.addEventListener('beforeunload', sendViewData);
                
                // גיבוי: שלח אחרי הזמן שהוגדר בהגדרות
                setTimeout(sendViewData, delayTime);
                
                // פונקציה לשיתוף
                window.trackShare = function(platform) {
                    const shareTitle = getArtworkTitle();
                    
                    fetch('<?php echo admin_url('admin-ajax.php'); ?>', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/x-www-form-urlencoded',
                        },
                        body: new URLSearchParams({
                            action: 'track_share',
                            artwork_id: artworkId,
                            artwork_title: shareTitle,
                            platform: platform
                        })
                    }).then(response => response.json())
                      .then(data => {})
                      .catch(err => {});
                };
            }
            
            // הפעל את המעקב כשהדף נטען
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', initTracking);
            } else {
                // הדף כבר נטען
                initTracking();
            }
            
            // גיבוי נוסף: נסה שוב אחרי 2 שניות (למקרה ש-Elementor טוען מאוחר)
            setTimeout(function() {
                if (typeof window.trackShare === 'undefined') {
                    initTracking();
                }
            }, 2000);
        })();
        </script>
        <style>
        .ebart-share-buttons {
            margin: 20px 0;
            padding: 15px;
            background: #f8f9fa;
            border-radius: 8px;
            text-align: center;
        }
        .ebart-share-buttons h4 {
            margin: 0 0 10px 0;
            font-size: 16px;
            color: #333;
        }
        .ebart-share-button {
            display: inline-block;
            margin: 5px;
            padding: 10px 20px;
            border-radius: 5px;
            color: white;
            text-decoration: none;
            font-size: 14px;
            transition: opacity 0.3s;
        }
        .ebart-share-button:hover {
            opacity: 0.8;
            color: white;
        }
        .ebart-share-facebook { background: #3b5998; }
        .ebart-share-twitter { background: #1da1f2; }
        .ebart-share-linkedin { background: #0077b5; }
        .ebart-share-whatsapp { background: #25d366; }
        </style>
        <?php
    }
    
    /**
     * AJAX handler לרישום צפייה
     */
    public function track_view_ajax() {
        $artwork_id = intval($_POST['artwork_id']);
        $artwork_title = sanitize_text_field($_POST['artwork_title'] ?? 'יצירה לא ידועה');
        $artwork_url = esc_url_raw($_POST['artwork_url'] ?? '');
        $view_time = intval($_POST['view_time']);
        
        // ✅ תיקון: אם הכותרת עדיין "יצירה לא ידועה", נסה לקבל אותה מהפוסט
        if ($artwork_title === 'יצירה לא ידועה' || empty($artwork_title)) {
            $post = get_post($artwork_id);
            if ($post) {
                $artwork_title = get_the_title($artwork_id);
            }
        }
        
        // שלח נתונים לשרת Node.js
        $response = wp_remote_post($this->api_url . '/track/view', array(
            'body' => json_encode(array(
                'artworkId' => $artwork_id,
                'artworkTitle' => $artwork_title,
                'artworkUrl' => $artwork_url,
                'viewTime' => $view_time
            )),
            'headers' => array(
                'Content-Type' => 'application/json'
            ),
            'timeout' => 5
        ));
        
        if (is_wp_error($response)) {
            wp_send_json_error(array('message' => $response->get_error_message()));
        } else {
            wp_send_json_success(array(
                'message' => 'צפייה נרשמה בהצלחה',
                'artwork_id' => $artwork_id,
                'artwork_title' => $artwork_title,
                'view_time' => $view_time
            ));
        }
    }
    
    /**
     * AJAX handler לרישום שיתוף
     */
    public function track_share_ajax() {
        $artwork_id = intval($_POST['artwork_id']);
        $artwork_title = sanitize_text_field($_POST['artwork_title'] ?? '');
        $platform = sanitize_text_field($_POST['platform']);
        
        // ✅ תיקון: אם אין כותרת, קבל אותה מהפוסט
        if (empty($artwork_title)) {
            $artwork_title = get_the_title($artwork_id);
        }
        
        // שלח נתונים לשרת Node.js
        $response = wp_remote_post($this->api_url . '/track/share', array(
            'body' => json_encode(array(
                'artworkId' => $artwork_id,
                'artworkTitle' => $artwork_title,
                'platform' => $platform
            )),
            'headers' => array(
                'Content-Type' => 'application/json'
            ),
            'timeout' => 5
        ));
        
        if (is_wp_error($response)) {
            wp_send_json_error(array('message' => $response->get_error_message()));
        } else {
            wp_send_json_success(array(
                'message' => 'שיתוף נרשם בהצלחה',
                'artwork_id' => $artwork_id,
                'artwork_title' => $artwork_title,
                'platform' => $platform
            ));
        }
    }
    
    /**
     * AJAX handler לרישום צפייה בעמוד גלריה
     */
    public function track_gallery_view_ajax() {
        $page_url = esc_url_raw($_POST['page_url']);
        $view_time = intval($_POST['view_time']);
        
        // שלח נתונים לשרת Node.js
        $response = wp_remote_post($this->api_url . '/track/gallery-view', array(
            'body' => json_encode(array(
                'pageUrl' => $page_url,
                'viewTime' => $view_time
            )),
            'headers' => array(
                'Content-Type' => 'application/json'
            ),
            'timeout' => 5
        ));
        
        if (is_wp_error($response)) {
            wp_send_json_error(array('message' => $response->get_error_message()));
        } else {
            wp_send_json_success(array(
                'message' => 'צפייה בגלריה נרשמה',
                'page_url' => $page_url,
                'view_time' => $view_time
            ));
        }
    }
    
    /**
     * AJAX handler לרישום קליק על יצירה בגלריה
     */
    public function track_gallery_click_ajax() {
        $artwork_url = esc_url_raw($_POST['artwork_url']);
        $artwork_slug = sanitize_text_field($_POST['artwork_slug']);
        $artwork_title = sanitize_text_field($_POST['artwork_title']);
        $gallery_url = esc_url_raw($_POST['gallery_url']);
        
        // ✅ תיקון: אם אין כותרת, נסה לקבל אותה מה-URL או מה-slug
        if (empty($artwork_title) || $artwork_title === 'לא ידוע') {
            // נסה למצוא את הפוסט לפי URL
            $post_id = url_to_postid($artwork_url);
            if ($post_id) {
                $artwork_title = get_the_title($post_id);
            }
        }
        
        // שלח נתונים לשרת Node.js
        $response = wp_remote_post($this->api_url . '/track/gallery-click', array(
            'body' => json_encode(array(
                'artworkUrl' => $artwork_url,
                'artworkSlug' => $artwork_slug,
                'artworkTitle' => $artwork_title,
                'galleryUrl' => $gallery_url
            )),
            'headers' => array(
                'Content-Type' => 'application/json'
            ),
            'timeout' => 5
        ));
        
        if (is_wp_error($response)) {
            wp_send_json_error(array('message' => $response->get_error_message()));
        } else {
            wp_send_json_success(array(
                'message' => 'קליק נרשם',
                'artwork_title' => $artwork_title
            ));
        }
    }
    
    /**
     * הוספת כפתורי שיתוף לתוכן
     */
    public function add_share_buttons($content) {
        // ✅ תיקון: בדוק את סוג הפוסט הנכון
        if (!is_singular('gallery_artwork') && !is_singular('artworks') && !is_singular('post')) {
            return $content;
        }
        
        global $post;
        $url = get_permalink($post->ID);
        $title = get_the_title($post->ID);
        $encoded_url = urlencode($url);
        $encoded_title = urlencode($title);
        
        $share_buttons = '
        <div class="ebart-share-buttons">
            <h4>שתף יצירה זו:</h4>
            <a href="https://www.facebook.com/sharer/sharer.php?u=' . $encoded_url . '" 
               class="ebart-share-button ebart-share-facebook" 
               target="_blank" 
               onclick="trackShare(\'facebook\'); return true;">
                📘 Facebook
            </a>
            <a href="https://twitter.com/intent/tweet?url=' . $encoded_url . '&text=' . $encoded_title . '" 
               class="ebart-share-button ebart-share-twitter" 
               target="_blank" 
               onclick="trackShare(\'twitter\'); return true;">
                🐦 Twitter
            </a>
            <a href="https://www.linkedin.com/sharing/share-offsite/?url=' . $encoded_url . '" 
               class="ebart-share-button ebart-share-linkedin" 
               target="_blank" 
               onclick="trackShare(\'linkedin\'); return true;">
                💼 LinkedIn
            </a>
            <a href="https://api.whatsapp.com/send?text=' . $encoded_title . '%20' . $encoded_url . '" 
               class="ebart-share-button ebart-share-whatsapp" 
               target="_blank" 
               onclick="trackShare(\'whatsapp\'); return true;">
                💬 WhatsApp
            </a>
        </div>
        ';
        
        return $content . $share_buttons;
    }
    
    /**
     * הוספת tracking לעמודי גלריה (לקליקים על כפתורים)
     */
    public function add_gallery_tracking_script() {
        global $post;
        
        // ✅ תיקון: בדוק את סוג הפוסט הנכון
        $is_gallery_page = false;
        $current_url = $_SERVER['REQUEST_URI'];
        $current_url_lower = strtolower($current_url);
        
        if (strpos($current_url_lower, 'gallery') !== false || 
            strpos($current_url_lower, '%d7%92%d7%9c%d7%a8%d7%99') !== false ||
            strpos($current_url, 'גלריה') !== false ||
            strpos($current_url, 'גלריית') !== false ||
            strpos($current_url, 'ציורים') !== false) {
            $is_gallery_page = true;
        }
        
        if (is_page() && $post) {
            $page_slug = $post->post_name;
            
            if (strpos($page_slug, 'gallery') !== false || 
                strpos($page_slug, 'גלריה') !== false ||
                strpos($page_slug, 'ציורים') !== false) {
                $is_gallery_page = true;
            }
        }
        
        if (is_post_type_archive('gallery_artwork')) {
            $is_gallery_page = true;
        }
        
        if (is_home() || is_front_page()) {
            $is_gallery_page = true;
        }
        
        if (!$is_gallery_page) {
            return;
        }
        
        ?>
        <!-- EB Art Analytics - Gallery Tracking Script -->
        <script>
        (function() {
            const startTime = Date.now();
            const galleryDelay = <?php echo $this->get_gallery_delay(); ?>; // זמן המתנה מההגדרות
            let gallerySent = false;
            
            // פונקציה לשליחת זמן צפייה בגלריה
            function sendGalleryView() {
                if (gallerySent) return;
                gallerySent = true;
                
                const viewTime = Math.floor((Date.now() - startTime) / 1000);
                
                // שלח נתוני צפייה בגלריה
                fetch('<?php echo admin_url('admin-ajax.php'); ?>', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/x-www-form-urlencoded',
                    },
                    body: new URLSearchParams({
                        action: 'track_gallery_view',
                        page_url: window.location.href,
                        view_time: viewTime
                    }),
                    keepalive: true
                }).then(response => response.json())
                  .then(data => {})
                  .catch(err => {});
            }
            
            // שלח כשעוזבים את העמוד
            window.addEventListener('beforeunload', sendGalleryView);
            
            // גיבוי: שלח אחרי הזמן שהוגדר בהגדרות
            setTimeout(sendGalleryView, galleryDelay);
            
            // מעקב אחרי קליקים על כפתורים
            const artworkButtons = document.querySelectorAll('a.artwork-view-button, a.artwork-card, .artwork-title a, h3.artwork-title a');
            
            artworkButtons.forEach(function(button, index) {
                button.addEventListener('click', function(e) {
                    const url = this.href;
                    
                    // ✅ תיקון: חילוץ שם היצירה בצורה טובה יותר
                    let artworkTitle = 'לא ידוע';
                    
                    // נסה למצוא את הכותרת בקרוב ביותר
                    const titleElement = this.querySelector('.artwork-title') || 
                                       this.closest('.artwork-card')?.querySelector('.artwork-title') ||
                                       this.closest('.artwork-item')?.querySelector('.artwork-title') ||
                                       this.closest('article')?.querySelector('h1, h2, h3') ||
                                       this.textContent.trim();
                    
                    if (titleElement) {
                        if (typeof titleElement === 'string') {
                            artworkTitle = titleElement;
                        } else if (titleElement.textContent) {
                            artworkTitle = titleElement.textContent.trim();
                        } else if (titleElement.innerText) {
                            artworkTitle = titleElement.innerText.trim();
                        }
                    }
                    
                    // אם עדיין לא מצאנו, נסה מה-URL
                    if (artworkTitle === 'לא ידוע' || artworkTitle.length === 0) {
                        const urlParts = url.split('/');
                        artworkTitle = decodeURIComponent(urlParts[urlParts.length - 2] || urlParts[urlParts.length - 1] || 'לא ידוע');
                    }
                    
                    // חלץ slug מה-URL
                    const urlParts = url.split('/');
                    const slug = decodeURIComponent(urlParts[urlParts.length - 2] || urlParts[urlParts.length - 1]);
                    
                    // שלח אירוע קליק
                    fetch('<?php echo admin_url('admin-ajax.php'); ?>', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/x-www-form-urlencoded',
                        },
                        body: new URLSearchParams({
                            action: 'track_gallery_click',
                            artwork_url: url,
                            artwork_slug: slug,
                            artwork_title: artworkTitle,
                            gallery_url: window.location.href
                        }),
                        keepalive: true
                    }).then(response => response.json())
                      .then(data => {})
                      .catch(err => {});
                });
            });
        })();
        </script>
        <?php
    }
    
    /**
     * עמוד לינקים שימושיים
     */
    public function useful_links_page() {
        // קבל את הלינקים השמורים
        $links = get_option('ebart_useful_links', array());
        
        ?>
        <div class="wrap">
            <h1>🔗 לינקים שימושיים</h1>
            
            <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                <h2>➕ הוסף לינק חדש</h2>
                <form id="add-link-form" style="max-width: 800px;">
                    <table class="form-table">
                        <tr>
                            <th scope="row"><label for="link_name">שם הלינק</label></th>
                            <td>
                                <input type="text" id="link_name" name="link_name" class="regular-text" required />
                                <p class="description">למשל: "לוח הבקרה של Analytics"</p>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row"><label for="link_url">כתובת URL</label></th>
                            <td>
                                <input type="url" id="link_url" name="link_url" class="regular-text" required />
                                <p class="description">למשל: https://example.com/dashboard</p>
                            </td>
                        </tr>
                        <tr>
                            <th scope="row"><label for="link_description">תיאור (אופציונלי)</label></th>
                            <td>
                                <textarea id="link_description" name="link_description" class="large-text" rows="3"></textarea>
                                <p class="description">תיאור קצר של הלינק</p>
                            </td>
                        </tr>
                    </table>
                    <p class="submit">
                        <button type="submit" class="button button-primary">💾 שמור לינק</button>
                    </p>
                </form>
            </div>
            
            <div id="message-container"></div>
            
            <div style="background: white; padding: 20px; border-radius: 8px; margin: 20px 0; box-shadow: 0 1px 3px rgba(0,0,0,0.1);">
                <h2>📋 הלינקים שלי</h2>
                
                <?php if (empty($links)): ?>
                    <p style="color: #666; text-align: center; padding: 40px 0;">
                        אין לינקים שמורים עדיין. הוסף את הלינק הראשון למעלה!
                    </p>
                <?php else: ?>
                    <table class="wp-list-table widefat fixed striped">
                        <thead>
                            <tr>
                                <th style="width: 25%;">שם</th>
                                <th style="width: 35%;">כתובת</th>
                                <th style="width: 30%;">תיאור</th>
                                <th style="width: 10%;">פעולות</th>
                            </tr>
                        </thead>
                        <tbody>
                            <?php foreach ($links as $index => $link): ?>
                                <tr>
                                    <td>
                                        <strong><?php echo esc_html($link['name']); ?></strong>
                                    </td>
                                    <td>
                                        <a href="<?php echo esc_url($link['url']); ?>" target="_blank" style="text-decoration: none;">
                                            🔗 <?php echo esc_html($link['url']); ?>
                                        </a>
                                    </td>
                                    <td>
                                        <span style="color: #666;">
                                            <?php echo esc_html($link['description'] ?: '-'); ?>
                                        </span>
                                    </td>
                                    <td>
                                        <button type="button" 
                                                class="button button-small delete-link" 
                                                data-index="<?php echo $index; ?>"
                                                style="background: #dc3232; color: white; border-color: #dc3232;">
                                            🗑️ מחק
                                        </button>
                                    </td>
                                </tr>
                            <?php endforeach; ?>
                        </tbody>
                    </table>
                <?php endif; ?>
            </div>
            
            <script>
            jQuery(document).ready(function($) {
                // הוספת לינק חדש
                $('#add-link-form').on('submit', function(e) {
                    e.preventDefault();
                    
                    const linkData = {
                        action: 'save_useful_link',
                        name: $('#link_name').val(),
                        url: $('#link_url').val(),
                        description: $('#link_description').val(),
                        nonce: '<?php echo wp_create_nonce('ebart_useful_links'); ?>'
                    };
                    
                    $.post(ajaxurl, linkData, function(response) {
                        if (response.success) {
                            showMessage('✅ הלינק נשמר בהצלחה!', 'success');
                            setTimeout(function() {
                                location.reload();
                            }, 1000);
                        } else {
                            showMessage('❌ שגיאה: ' + (response.data?.message || 'לא ניתן לשמור את הלינק'), 'error');
                        }
                    });
                });
                
                // מחיקת לינק
                $('.delete-link').on('click', function() {
                    if (!confirm('האם אתה בטוח שברצונך למחוק לינק זה?')) {
                        return;
                    }
                    
                    const index = $(this).data('index');
                    
                    $.post(ajaxurl, {
                        action: 'delete_useful_link',
                        index: index,
                        nonce: '<?php echo wp_create_nonce('ebart_useful_links'); ?>'
                    }, function(response) {
                        if (response.success) {
                            showMessage('✅ הלינק נמחק בהצלחה!', 'success');
                            setTimeout(function() {
                                location.reload();
                            }, 1000);
                        } else {
                            showMessage('❌ שגיאה: ' + (response.data?.message || 'לא ניתן למחוק את הלינק'), 'error');
                        }
                    });
                });
                
                // פונקציה להצגת הודעות
                function showMessage(message, type) {
                    const messageClass = type === 'success' ? 'notice-success' : 'notice-error';
                    const html = '<div class="notice ' + messageClass + ' is-dismissible" style="margin: 10px 0;"><p>' + message + '</p></div>';
                    $('#message-container').html(html);
                    
                    // גלול למעלה כדי לראות את ההודעה
                    $('html, body').animate({ scrollTop: 0 }, 300);
                }
            });
            </script>
            
            <style>
                .wp-list-table a {
                    word-break: break-all;
                }
                .delete-link:hover {
                    background: #c62828 !important;
                    border-color: #c62828 !important;
                }
            </style>
        </div>
        <?php
    }
    
    /**
     * AJAX handler לשמירת לינק חדש
     */
    public function save_useful_link_ajax() {
        check_ajax_referer('ebart_useful_links', 'nonce');
        
        if (!current_user_can('manage_options')) {
            wp_send_json_error(array('message' => 'אין לך הרשאות מספיקות'));
        }
        
        $name = sanitize_text_field($_POST['name']);
        $url = esc_url_raw($_POST['url']);
        $description = sanitize_textarea_field($_POST['description']);
        
        if (empty($name) || empty($url)) {
            wp_send_json_error(array('message' => 'שם וכתובת URL הם שדות חובה'));
        }
        
        // קבל את הלינקים הקיימים
        $links = get_option('ebart_useful_links', array());
        
        // הוסף את הלינק החדש
        $links[] = array(
            'name' => $name,
            'url' => $url,
            'description' => $description,
            'created_at' => current_time('mysql')
        );
        
        // שמור
        update_option('ebart_useful_links', $links);
        
        wp_send_json_success(array('message' => 'הלינק נשמר בהצלחה'));
    }
    
    /**
     * AJAX handler למחיקת לינק
     */
    public function delete_useful_link_ajax() {
        check_ajax_referer('ebart_useful_links', 'nonce');
        
        if (!current_user_can('manage_options')) {
            wp_send_json_error(array('message' => 'אין לך הרשאות מספיקות'));
        }
        
        $index = intval($_POST['index']);
        
        // קבל את הלינקים הקיימים
        $links = get_option('ebart_useful_links', array());
        
        // בדוק אם האינדקס תקין
        if (!isset($links[$index])) {
            wp_send_json_error(array('message' => 'לינק לא נמצא'));
        }
        
        // מחק את הלינק
        array_splice($links, $index, 1);
        
        // שמור
        update_option('ebart_useful_links', $links);
        
        wp_send_json_success(array('message' => 'הלינק נמחק בהצלחה'));
    }
}

// אתחול הפלאגין
new EBArt_Analytics_Tracker();
