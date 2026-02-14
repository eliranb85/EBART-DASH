<?php
/**
 * Plugin Name: EB Art – תוכן דף מהאפליקציה
 * Description: מציג בדף את התוכן שמנהלים באפליקציית הניהול (כותרת, טקסט, תמונה, כפתור). משתמש ב-Shortcode.
 * Version: 1.0.0
 * Author: EB Art
 * Text Domain: ebart-page-content
 * Requires at least: 5.0
 */

if (!defined('ABSPATH')) {
    exit;
}

class EBArt_Page_Content {

    const OPTION_API_URL = 'ebart_page_content_api_url';
    const OPTION_PAGE_ID = 'ebart_page_content_page_id';
    const CACHE_KEY = 'ebart_page_content_cache';
    const CACHE_TTL = 300; // 5 דקות
    const LAST_ERROR_KEY = 'ebart_page_content_last_error';

    public static function init() {
        add_shortcode('ebart_page_content', array(__CLASS__, 'shortcode'));
        add_action('admin_menu', array(__CLASS__, 'add_admin_menu'));
        add_action('admin_init', array(__CLASS__, 'register_settings'));
        add_action('update_option_' . self::OPTION_API_URL, array(__CLASS__, 'clear_cache'));
        add_action('update_option_' . self::OPTION_PAGE_ID, array(__CLASS__, 'clear_cache'));
        add_action('wp_enqueue_scripts', array(__CLASS__, 'enqueue_styles'));
        add_action('admin_enqueue_scripts', array(__CLASS__, 'admin_styles'));
    }

    public static function get_api_url() {
        $default = 'https://volvo-stages-wrestling-animation.trycloudflare.com';
        return trim(get_option(self::OPTION_API_URL, $default)) ?: $default;
    }

    public static function get_page_id() {
        return trim(get_option(self::OPTION_PAGE_ID, 'main')) ?: 'main';
    }

    public static function set_last_error($message, $detail = '') {
        set_transient(self::LAST_ERROR_KEY, array(
            'message' => $message,
            'detail'  => $detail,
            'time'    => current_time('mysql'),
        ), 3600);
    }

    public static function get_last_error() {
        return get_transient(self::LAST_ERROR_KEY);
    }

    /**
     * רשימת כל בלוקי התוכן מה-API (לדשבורד).
     */
    public static function fetch_content_list() {
        $api_url = self::get_api_url();
        if (empty($api_url)) {
            return array();
        }
        $url = rtrim($api_url, '/') . '/api/page-content';
        $response = wp_remote_get($url, array('timeout' => 15, 'sslverify' => true));
        if (is_wp_error($response) || wp_remote_retrieve_response_code($response) !== 200) {
            return array();
        }
        $body = wp_remote_retrieve_body($response);
        $data = json_decode($body, true);
        return is_array($data) ? $data : array();
    }

    public static function fetch_content($page_id = null) {
        $api_url = self::get_api_url();
        if ($page_id === null || $page_id === '') {
            $page_id = self::get_page_id();
        }
        $page_id = sanitize_text_field($page_id);
        if ($page_id === '') {
            $page_id = 'main';
        }
        if (empty($api_url)) {
            self::set_last_error('לא הוגדרה כתובת API', 'הזן כתובת שרת ב־הגדרות → EB Art תוכן דף');
            return null;
        }
        $url = rtrim($api_url, '/') . '/api/page-content/' . rawurlencode($page_id);

        $cache_key = self::CACHE_KEY . '_' . $page_id;
        $cached = get_transient($cache_key);
        if ($cached !== false) {
            delete_transient(self::LAST_ERROR_KEY);
            return $cached;
        }

        $response = wp_remote_get($url, array(
            'timeout' => 15,
            'sslverify' => true,
        ));

        if (is_wp_error($response)) {
            $msg = $response->get_error_message();
            self::set_last_error('שגיאת חיבור לשרת', $msg . ' – הכתובת חייבת להיות נגישה מהשרת של וורדפרס (לא מהדפדפן). אם וורדפרס באינטרנט, localhost לא יעבוד – השתמש בכתובת ציבורית (טונל Cloudflare, ngrok, או שרת באינטרנט).');
            return null;
        }
        $code = wp_remote_retrieve_response_code($response);
        if ($code !== 200) {
            $body = wp_remote_retrieve_body($response);
            self::set_last_error('השרת החזיר קוד ' . $code, $body ? wp_strip_all_tags(substr($body, 0, 200)) : '');
            return null;
        }
        $body = wp_remote_retrieve_body($response);
        $data = json_decode($body, true);
        if (!is_array($data)) {
            self::set_last_error('תשובה לא תקינה מה-API', 'השרת לא החזיר JSON תקין.');
            return null;
        }
        delete_transient(self::LAST_ERROR_KEY);
        set_transient($cache_key, $data, self::CACHE_TTL);
        return $data;
    }

    public static function shortcode($atts) {
        wp_enqueue_style('ebart-page-content');
        $atts = shortcode_atts(array('id' => '', 'page_id' => ''), $atts, 'ebart_page_content');
        $page_id = trim((string) $atts['id']) !== '' ? $atts['id'] : (trim((string) $atts['page_id']) !== '' ? $atts['page_id'] : self::get_page_id());
        $page_id = sanitize_text_field($page_id);
        if ($page_id === '') {
            $page_id = 'main';
        }
        $data = self::fetch_content($page_id);
        if (!$data) {
            if (current_user_can('manage_options')) {
                $err = self::get_last_error();
                $detail = '';
                if ($err && !empty($err['message'])) {
                    $detail = '<strong>' . esc_html($err['message']) . '</strong>';
                    if (!empty($err['detail'])) {
                        $detail .= '<br><span style="font-size:0.9em">' . esc_html($err['detail']) . '</span>';
                    }
                }
                if (!$detail) {
                    $detail = 'בדוק ב<strong>הגדרות → EB Art תוכן דף</strong> שהכתובת של ה-API נכונה והשרת פעיל.';
                }
                return '<div class="ebart-page-content ebart-page-content--error">' .
                    '<p>תוכן לא זמין.</p><p>' . $detail . '</p>' .
                    '<p>הבקשה נעשית <em>מהשרת של וורדפרס</em> לכתובת שהזנת. אם האתר על אירוח באינטרנט, הזן כתובת ציבורית (טונל או שרת) – לא localhost.</p>' .
                    '</div>';
            }
            return '';
        }

        $title   = isset($data['title']) ? $data['title'] : '';
        $text    = isset($data['text']) ? $data['text'] : '';
        $image   = isset($data['imageUrl']) ? $data['imageUrl'] : '';
        $btn_txt = isset($data['buttonLabel']) ? $data['buttonLabel'] : '';
        $btn_url = isset($data['buttonLink']) ? $data['buttonLink'] : '#';

        ob_start();
        ?>
        <div class="ebart-page-content" data-page-id="<?php echo esc_attr($page_id); ?>">
            <?php if (!empty($image)) : ?>
                <div class="ebart-page-content__image">
                    <img src="<?php echo esc_url($image); ?>" alt="<?php echo esc_attr($title); ?>" loading="lazy" />
                </div>
            <?php endif; ?>
            <?php if (!empty($title)) : ?>
                <h2 class="ebart-page-content__title"><?php echo esc_html($title); ?></h2>
            <?php endif; ?>
            <?php if (!empty($text)) : ?>
                <div class="ebart-page-content__text"><?php echo wp_kses_post(nl2br($text)); ?></div>
            <?php endif; ?>
            <?php if (!empty($btn_txt)) : ?>
                <a href="<?php echo esc_url($btn_url); ?>" class="ebart-page-content__button"><?php echo esc_html($btn_txt); ?></a>
            <?php endif; ?>
        </div>
        <?php
        return ob_get_clean();
    }

    public static function enqueue_styles() {
        wp_register_style(
            'ebart-page-content',
            plugin_dir_url(__FILE__) . 'assets/front.css',
            array(),
            '1.0.0'
        );
    }

    public static function admin_styles($hook) {
        if (strpos($hook, 'ebart-page-content') === false) {
            return;
        }
        echo '<style>
            .ebart-page-content-admin-box { max-width: 600px; margin: 1em 0; padding: 1em; background: #f0f0f1; border-right: 4px solid #8B6F47; }
            .ebart-page-content-admin-box code { background: #fff; padding: 2px 6px; }
            .ebart-shortcodes-dashboard { max-width: 900px; }
            .ebart-shortcodes-table { width: 100%; border-collapse: collapse; margin-top: 1em; background: #fff; box-shadow: 0 1px 3px rgba(0,0,0,0.08); border-radius: 8px; overflow: hidden; }
            .ebart-shortcodes-table th, .ebart-shortcodes-table td { padding: 12px 16px; text-align: right; border-bottom: 1px solid #eee; }
            .ebart-shortcodes-table th { background: #f8f9fa; font-weight: 600; }
            .ebart-shortcodes-table tr:last-child td { border-bottom: 0; }
            .ebart-shortcode-cell { font-family: ui-monospace, monospace; font-size: 13px; }
            .ebart-shortcode-cell code { background: #f0f0f1; padding: 6px 10px; border-radius: 4px; display: inline-block; user-select: all; }
            .ebart-copy-btn { margin-right: 8px; }
            .ebart-dashboard-empty { padding: 2em; text-align: center; background: #f8f9fa; border-radius: 8px; color: #666; }
            .ebart-dashboard-refresh { margin-bottom: 1em; }
        </style>';
    }

    public static function add_admin_menu() {
        add_options_page(
            'EB Art – תוכן דף',
            'EB Art תוכן דף',
            'manage_options',
            'ebart-page-content',
            array(__CLASS__, 'settings_page')
        );
        add_options_page(
            'השורטקודס – EB Art',
            'EB Art השורטקודס',
            'manage_options',
            'ebart-page-content-shortcodes',
            array(__CLASS__, 'shortcodes_dashboard_page')
        );
    }

    public static function clear_cache() {
        delete_transient(self::CACHE_KEY . '_main');
        $page_id = self::get_page_id();
        if ($page_id !== 'main') {
            delete_transient(self::CACHE_KEY . '_' . $page_id);
        }
    }

    public static function register_settings() {
        register_setting('ebart_page_content', self::OPTION_API_URL, array(
            'type' => 'string',
            'sanitize_callback' => 'esc_url_raw',
        ));
        register_setting('ebart_page_content', self::OPTION_PAGE_ID, array(
            'type' => 'string',
            'sanitize_callback' => function ($v) {
                $v = sanitize_text_field($v);
                return $v ? $v : 'main';
            },
        ));
    }

    public static function settings_page() {
        $api_url = self::get_api_url();
        $page_id = self::get_page_id();
        ?>
        <div class="wrap">
            <h1>EB Art – תוכן דף מהאפליקציה</h1>

            <div class="ebart-page-content-admin-box">
                <h2 style="margin-top:0;">מה לעשות</h2>
                <ol style="margin: 0.5em 0; padding-right: 1.5em;">
                    <li>באפליקציית הניהול: ערוך תוכן בטאב <strong>תוכן דף באתר</strong> (כותרת, טקסט, תמונה, כפתור) ושמור.</li>
                    <li>כאן: הזן את <strong>כתובת השרת</strong> של האפליקציה (ללא <code>/api/...</code>). לדוגמה: <code>https://your-server.com</code> או <code>http://localhost:5000</code>.</li>
                    <li>בדף או בעמוד בוורדפרס הוסף את ה-Shortcode: <code>[ebart_page_content]</code>.</li>
                </ol>
                <p style="margin-bottom:0;">התוכן יוצג אוטומטית ויתעדכן לפי מה שנשמר באפליקציה (עם cache של כ־5 דקות).</p>
            </div>

            <?php
            $last_err = self::get_last_error();
            if ($last_err && !empty($last_err['message'])) {
                echo '<div class="notice notice-warning inline"><p><strong>שגיאה אחרונה:</strong> ' . esc_html($last_err['message']);
                if (!empty($last_err['detail'])) {
                    echo '<br><span style="font-size:12px">' . esc_html($last_err['detail']) . '</span>';
                }
                echo '</p></div>';
            }
            ?>

            <form method="post" action="options.php">
                <?php settings_fields('ebart_page_content'); ?>
                <table class="form-table">
                    <tr>
                        <th scope="row"><label for="<?php echo esc_attr(self::OPTION_API_URL); ?>">כתובת שרת ה-API</label></th>
                        <td>
                            <input type="url" id="<?php echo esc_attr(self::OPTION_API_URL); ?>"
                                   name="<?php echo esc_attr(self::OPTION_API_URL); ?>"
                                   value="<?php echo esc_attr($api_url); ?>"
                                   class="regular-text" placeholder="https://your-server.com" />
                            <p class="description">כתובת בסיס של שרת Node.js (ללא /api/page-content). <strong>חשוב:</strong> הבקשה נשלחת מהשרת של וורדפרס – אם האתר על אירוח באינטרנט, <code>localhost</code> לא יעבוד. השתמש בכתובת ציבורית (למשל טונל Cloudflare או שרת באינטרנט).</p>
                        </td>
                    </tr>
                    <tr>
                        <th scope="row"><label for="<?php echo esc_attr(self::OPTION_PAGE_ID); ?>">מזהה דף (Page ID)</label></th>
                        <td>
                            <input type="text" id="<?php echo esc_attr(self::OPTION_PAGE_ID); ?>"
                                   name="<?php echo esc_attr(self::OPTION_PAGE_ID); ?>"
                                   value="<?php echo esc_attr($page_id); ?>"
                                   class="regular-text" placeholder="main" />
                            <p class="description">ברירת מחדל: <code>main</code>. השאר כך unless הוספת דפי תוכן נוספים ב-API.</p>
                        </td>
                    </tr>
                </table>
                <?php submit_button('שמור הגדרות'); ?>
            </form>

            <?php
            if (!empty($api_url)) {
                $test_url = add_query_arg(array('ebart_test' => '1', 'ebart_nonce' => wp_create_nonce('ebart_test')), menu_page_url('ebart-page-content', false));
                $shortcodes_url = admin_url('options-general.php?page=ebart-page-content-shortcodes');
                echo '<p style="margin-top:1em;"><a href="' . esc_url($test_url) . '" class="button">בדוק חיבור ל-API</a> ';
                echo ' <a href="' . esc_url($shortcodes_url) . '" class="button">השורטקודס האפשריים</a></p>';
            }
            if (isset($_GET['ebart_test']) && wp_verify_nonce($_GET['ebart_nonce'] ?? '', 'ebart_test')) {
                $url = rtrim(self::get_api_url(), '/') . '/api/page-content/' . rawurlencode(self::get_page_id());
                $response = wp_remote_get($url, array('timeout' => 10, 'sslverify' => true));
                echo '<div class="ebart-page-content-admin-box" style="margin-top:1em;">';
                echo '<h3>תוצאת בדיקה</h3>';
                if (is_wp_error($response)) {
                    echo '<p style="color:#b32d2e;"><strong>שגיאה:</strong> ' . esc_html($response->get_error_message()) . '</p>';
                    echo '<p>וורדפרס רץ על שרת אחר מהמחשב שלך – אם הזנת <code>localhost</code>, השרת של וורדפרס מנסה להגיע ל-localhost של עצמו. השתמש בכתובת ציבורית (טונל Cloudflare, ngrok, או שרת באינטרנט).</p>';
                } else {
                    $code = wp_remote_retrieve_response_code($response);
                    $body = wp_remote_retrieve_body($response);
                    echo '<p><strong>כתובת שנבדקה:</strong> <code>' . esc_html($url) . '</code></p>';
                    echo '<p><strong>קוד תשובה:</strong> ' . esc_html($code) . '</p>';
                    if ($code === 200) {
                        $data = json_decode($body, true);
                        if (is_array($data)) {
                            echo '<p style="color:#00a32a;"><strong>החיבור עבד.</strong> התוכן אמור להופיע בדף עם ה-Shortcode.</p>';
                        } else {
                            echo '<p style="color:#b32d2e;">השרת החזיר תשובה אבל לא JSON תקין.</p>';
                        }
                    } else {
                        echo '<p style="color:#b32d2e;">השרת החזיר קוד ' . esc_html($code) . '.</p>';
                    }
                }
                echo '</div>';
            }
            ?>

            <div class="ebart-page-content-admin-box" style="margin-top: 2em;">
                <h3>שימוש בדף – כמה Shortcodes</h3>
                <p>אפשר להציג <strong>מספר בלוקי תוכן</strong> באותו דף או בדפים שונים. כל בלוק מוגדר באפליקציית הניהול עם מזהה (למשל main, hero, about).</p>
                <p><strong>ברירת מחדל (בלוק main):</strong></p>
                <p><code>[ebart_page_content]</code></p>
                <p><strong>בלוק לפי מזהה:</strong></p>
                <p><code>[ebart_page_content id="hero"]</code> &nbsp; <code>[ebart_page_content id="about"]</code> &nbsp; <code>[ebart_page_content id="contact"]</code></p>
                <p>החלף <code>hero</code>, <code>about</code> וכו' במזהה הבלוק שיצרת בטאב "תוכן דף באתר" באפליקציה.</p>
            </div>
        </div>
        <?php
    }

    /**
     * דשבורד – רשימת השורטקודס האפשריים.
     */
    public static function shortcodes_dashboard_page() {
        $api_url = self::get_api_url();
        $list = array();
        if (!empty($api_url)) {
            $list = self::fetch_content_list();
        }
        $default_id = self::get_page_id();
        ?>
        <div class="wrap ebart-shortcodes-dashboard">
            <h1>השורטקודס האפשריים – EB Art תוכן דף</h1>
            <p class="description">בלוקי התוכן שמוגדרים באפליקציית הניהול. העתק את ה-Shortcode והדבק בדף או בעמוד.</p>

            <p class="ebart-dashboard-refresh">
                <a href="<?php echo esc_url(admin_url('options-general.php?page=ebart-page-content-shortcodes')); ?>" class="button">רענן רשימה</a>
                <a href="<?php echo esc_url(admin_url('options-general.php?page=ebart-page-content')); ?>" class="button">הגדרות API</a>
            </p>

            <?php if (empty($api_url)) : ?>
                <div class="ebart-dashboard-empty">
                    <p>לא הוגדרה כתובת API. גש ל<strong>הגדרות → EB Art תוכן דף</strong> והזן את כתובת השרת.</p>
                </div>
            <?php elseif (empty($list)) : ?>
                <div class="ebart-dashboard-empty">
                    <p>לא נמצאו בלוקים, או שהשרת לא זמין. וודא שהאפליקציה רצה ויש בלוקים בטאב "תוכן דף באתר", ואז רענן.</p>
                    <p>אפשר תמיד להשתמש ב-Shortcode ברירת המחדל: <code>[ebart_page_content]</code> (מזהה: <?php echo esc_html($default_id); ?>).</p>
                </div>
            <?php else : ?>
                <table class="ebart-shortcodes-table">
                    <thead>
                        <tr>
                            <th>מזהה בלוק</th>
                            <th>כותרת (תצוגה)</th>
                            <th>Shortcode</th>
                            <th>העתקה</th>
                        </tr>
                    </thead>
                    <tbody>
                        <?php foreach ($list as $item) :
                            $page_id = isset($item['pageId']) ? $item['pageId'] : '';
                            if ($page_id === '') continue;
                            $title = isset($item['title']) ? $item['title'] : '—';
                            $shortcode = '[ebart_page_content id="' . esc_attr($page_id) . '"]';
                            ?>
                            <tr>
                                <td><strong><?php echo esc_html($page_id); ?></strong></td>
                                <td><?php echo esc_html($title); ?></td>
                                <td class="ebart-shortcode-cell"><code><?php echo esc_html($shortcode); ?></code></td>
                                <td>
                                    <button type="button" class="button ebart-copy-btn" data-shortcode="<?php echo esc_attr($shortcode); ?>">העתק</button>
                                </td>
                            </tr>
                        <?php endforeach; ?>
                    </tbody>
                </table>
                <p style="margin-top:1em; color:#666;">
                    <strong>ברירת מחדל:</strong> <code>[ebart_page_content]</code> מציג את הבלוק לפי המזהה שמוגדר בהגדרות (כרגיל: <?php echo esc_html($default_id); ?>).
                </p>
            <?php endif; ?>
        </div>
        <script>
        (function() {
            document.querySelectorAll('.ebart-copy-btn').forEach(function(btn) {
                btn.addEventListener('click', function() {
                    var code = this.getAttribute('data-shortcode');
                    if (!code) return;
                    if (navigator.clipboard && navigator.clipboard.writeText) {
                        navigator.clipboard.writeText(code).then(function() {
                            var t = btn.textContent;
                            btn.textContent = 'הועתק!';
                            setTimeout(function() { btn.textContent = t; }, 1500);
                        });
                    } else {
                        var ta = document.createElement('textarea');
                        ta.value = code;
                        document.body.appendChild(ta);
                        ta.select();
                        document.execCommand('copy');
                        document.body.removeChild(ta);
                        var t = btn.textContent;
                        btn.textContent = 'הועתק!';
                        setTimeout(function() { btn.textContent = t; }, 1500);
                    }
                });
            });
        })();
        </script>
        <?php
    }
}

EBArt_Page_Content::init();
