# 🎨 CSS Variables - מדריך מלא

## משתני CSS של העיצוב החדש

כל המשתנים זמינים תחת `:root` ו-`body.dark-mode`

---

## 🎨 צבעים - מצב בהיר

### רקעים
```css
--bg-primary: #FAFAF9          /* רקע ראשי */
--bg-secondary: #FFFFFF         /* רקע משני */
--bg-card: #FFFFFF             /* רקע קלפים */
--bg-hover: #F8F7F4            /* רקע האבר */
--bg-filter: #FDFCFB           /* רקע פילטרים */
```

### גרדיאנטים
```css
--bg-header: linear-gradient(135deg, #1a1a1a 0%, #2d2d2d 50%, #1a1a1a 100%)
--bg-menu: rgba(255, 255, 255, 0.95)
--bg-table-header: linear-gradient(to bottom, #F5F3EF 0%, #EBE8E2 100%)
--bg-expanded: linear-gradient(to bottom, #F9F8F6 0%, #FFFFFF 100%)
```

### צבעי אקסנט (זהב)
```css
--accent-color: #C9A961        /* זהב ראשי */
--accent-hover: #B89651        /* זהב האבר */
--accent-dark: #8B7355         /* זהב כהה */
--accent-light: #E8D4A0        /* זהב בהיר */
--accent-focus: rgba(201, 169, 97, 0.15)  /* זהב פוקוס */
```

### צבעי טקסט
```css
--text-primary: #1C1917        /* טקסט ראשי */
--text-secondary: #44403C      /* טקסט משני */
--text-header: #FFFFFF         /* טקסט כותרת */
--text-muted: #78716C          /* טקסט עמום */
--text-accent: #B8860B         /* טקסט זהב */
```

### גבולות
```css
--border-color: #E7E5E1        /* גבול רגיל */
--border-light: rgba(0, 0, 0, 0.05)  /* גבול בהיר */
--border-table: #F0EDE8        /* גבול טבלה */
--border-accent: #D4AF37       /* גבול זהב */
```

### צללים
```css
--shadow-sm: 0 1px 3px 0 rgba(0, 0, 0, 0.06), 0 1px 2px 0 rgba(0, 0, 0, 0.04)
--shadow-md: 0 4px 8px -2px rgba(0, 0, 0, 0.08), 0 2px 4px -1px rgba(0, 0, 0, 0.06)
--shadow-lg: 0 10px 24px -3px rgba(0, 0, 0, 0.1), 0 4px 12px -2px rgba(0, 0, 0, 0.08)
--shadow-xl: 0 20px 40px -5px rgba(0, 0, 0, 0.12), 0 10px 20px -5px rgba(0, 0, 0, 0.08)
--shadow-2xl: 0 25px 50px -12px rgba(0, 0, 0, 0.15)
--shadow-inner: inset 0 2px 4px 0 rgba(0, 0, 0, 0.04)
```

---

## 🌙 צבעים - מצב כהה

### רקעים
```css
--bg-primary: #0D0D0D          /* שחור */
--bg-secondary: #1A1A1A        /* אפור כהה מאוד */
--bg-card: #1F1F1F            /* אפור כהה */
--bg-hover: #2A2A2A           /* אפור בינוני */
--bg-filter: #151515          /* שחור-אפור */
```

### גרדיאנטים
```css
--bg-header: linear-gradient(135deg, #000000 0%, #1a1a1a 50%, #000000 100%)
--bg-menu: rgba(26, 26, 26, 0.95)
--bg-table-header: linear-gradient(to bottom, #1A1A1A 0%, #252525 100%)
--bg-expanded: linear-gradient(to bottom, #1F1F1F 0%, #151515 100%)
```

### צבעי אקסנט (זהב בהיר)
```css
--accent-color: #D4AF37        /* זהב בהיר */
--accent-hover: #E8C869        /* זהב בהיר מאוד */
--accent-dark: #A08628         /* זהב כהה */
--accent-light: #F0E5C3        /* זהב בהיר מאוד */
--accent-focus: rgba(212, 175, 55, 0.2)
```

### צבעי טקסט
```css
--text-primary: #F5F5F4        /* לבן-אפור */
--text-secondary: #D6D3D1      /* אפור בהיר */
--text-header: #FFFFFF         /* לבן */
--text-muted: #A8A29E          /* אפור בינוני */
--text-accent: #E8D4A0         /* זהב בהיר */
```

### גבולות
```css
--border-color: #2D2D2D        /* אפור כהה */
--border-light: rgba(255, 255, 255, 0.08)
--border-table: #252525        /* אפור כהה מאוד */
--border-accent: #C9A961       /* זהב */
```

### צללים כהים
```css
--shadow-sm: 0 1px 3px 0 rgba(0, 0, 0, 0.4), 0 1px 2px 0 rgba(0, 0, 0, 0.3)
--shadow-md: 0 4px 8px -2px rgba(0, 0, 0, 0.5), 0 2px 4px -1px rgba(0, 0, 0, 0.4)
--shadow-lg: 0 10px 24px -3px rgba(0, 0, 0, 0.6), 0 4px 12px -2px rgba(0, 0, 0, 0.5)
--shadow-xl: 0 20px 40px -5px rgba(0, 0, 0, 0.7), 0 10px 20px -5px rgba(0, 0, 0, 0.6)
--shadow-2xl: 0 25px 50px -12px rgba(0, 0, 0, 0.8)
--shadow-inner: inset 0 2px 4px 0 rgba(0, 0, 0, 0.3)
```

---

## 📏 מידות

### פונטים
```css
--font-size-xs: 0.75rem        /* 12px */
--font-size-sm: 0.875rem       /* 14px */
--font-size-base: 1rem         /* 16px */
--font-size-lg: 1.125rem       /* 18px */
--font-size-xl: 1.25rem        /* 20px */
--font-size-2xl: 1.5rem        /* 24px */
--font-size-3xl: 2rem          /* 32px */
--font-size-4xl: 2.5rem        /* 40px */
```

### גובה שורה
```css
--line-height-tight: 1.2
--line-height-normal: 1.6
--line-height-relaxed: 1.8
```

### רווחים (Spacing)
```css
--spacing-1: 0.25rem           /* 4px */
--spacing-2: 0.5rem            /* 8px */
--spacing-3: 0.75rem           /* 12px */
--spacing-4: 1rem              /* 16px */
--spacing-5: 1.25rem           /* 20px */
--spacing-6: 1.5rem            /* 24px */
--spacing-8: 2rem              /* 32px */
--spacing-10: 2.5rem           /* 40px */
--spacing-12: 3rem             /* 48px */
```

### פינות מעוגלות
```css
--radius-sm: 0.375rem          /* 6px */
--radius-md: 0.625rem          /* 10px */
--radius-lg: 0.875rem          /* 14px */
--radius-xl: 1.25rem           /* 20px */
--radius-2xl: 1.5rem           /* 24px */
--radius-full: 9999px          /* עיגול מלא */
```

---

## ⚡ אנימציות

### זמנים
```css
--transition-fast: 150ms cubic-bezier(0.4, 0, 0.2, 1)
--transition-base: 250ms cubic-bezier(0.4, 0, 0.2, 1)
--transition-slow: 350ms cubic-bezier(0.4, 0, 0.2, 1)
--transition-smooth: 400ms cubic-bezier(0.23, 1, 0.32, 1)
```

### פוקוס
```css
--focus-ring: 0 0 0 3px rgba(201, 169, 97, 0.25)
--focus-ring-offset: 2px
```

---

## 🎯 שימוש

### דוגמה:
```css
.my-element {
  background: var(--bg-card);
  color: var(--text-primary);
  padding: var(--spacing-4);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);
  transition: all var(--transition-smooth);
}

.my-element:hover {
  box-shadow: var(--shadow-xl);
  transform: translateY(-2px);
}

.my-button {
  background: linear-gradient(135deg, var(--accent-color) 0%, var(--accent-hover) 100%);
  color: white;
  padding: var(--spacing-3) var(--spacing-6);
  border-radius: var(--radius-md);
  font-size: var(--font-size-base);
  box-shadow: var(--shadow-sm);
}

.my-button:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-lg);
}
```

---

## 📚 טיפים

### 1. שימוש עקבי
השתמש במשתנים בכל מקום, אל תכתוב ערכים ישירות:
```css
/* ❌ לא טוב */
background: #C9A961;
padding: 16px;

/* ✅ טוב */
background: var(--accent-color);
padding: var(--spacing-4);
```

### 2. מעברים
תמיד הוסף מעברים לאלמנטים אינטראקטיביים:
```css
.element {
  transition: all var(--transition-smooth);
}
```

### 3. צללים
השתמש בצללים מדורגים:
- `shadow-sm` - אלמנטים קטנים
- `shadow-md` - כפתורים וקלפים
- `shadow-lg` - מודלים קטנים
- `shadow-xl` - מודלים גדולים
- `shadow-2xl` - אלמנטים מרחפים

### 4. רווחים
השתמש במערכת 8px:
- `spacing-1` (4px) - רווח קטן מאוד
- `spacing-2` (8px) - רווח קטן
- `spacing-4` (16px) - רווח בינוני
- `spacing-6` (24px) - רווח גדול
- `spacing-8` (32px) - רווח גדול מאוד

---

## 🎨 הדגמה

### כפתור מלא:
```css
.btn-elegant {
  /* מידות */
  padding: var(--spacing-3) var(--spacing-8);
  font-size: var(--font-size-base);
  
  /* צבעים */
  background: linear-gradient(135deg, var(--accent-color) 0%, var(--accent-hover) 100%);
  color: white;
  border: 1px solid var(--accent-dark);
  
  /* צורה */
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);
  
  /* אנימציה */
  transition: all var(--transition-smooth);
  cursor: pointer;
}

.btn-elegant:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-xl);
}
```

---

_EB ART Management • 2026 • עיצוב אלגנטי ומקצועי_
