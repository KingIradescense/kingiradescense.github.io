# Portfolio Website — Project Plan

## Goal
A personal portfolio to showcase projects built during Codecademy courses,
with a **retro Frutiger Aero** look (think mid-2000s: glossy glass panels,
sky-blue and grass-green gradients, bubbles, water, aqua "gel" buttons).

## Pages
| Page          | File           | Purpose                                         |
|---------------|----------------|-------------------------------------------------|
| Home          | `index.html`   | Intro/hero, short "about me", project gallery   |
| Résumé        | `resume.html`  | Skills, education, experience, courses          |
| Contact       | `contact.html` | Contact form + links (email, GitHub, LinkedIn)  |

## Visual language
- **Palette:** sky blue `#3fa9f5`, aqua `#7fe3ff`, lime `#8ed94a`, grass `#3c9a2e`, white glass `rgba(255,255,255,.55)`
- **Type:** Segoe UI (the Vista/7 system font) → fallback to system sans-serif
- **Surfaces:** frosted glass panels with a white top highlight ("gloss")
- **Buttons:** pill-shaped aqua gel buttons with a shine strip
- **Background:** sky gradient, rolling green hill, floating bubbles

## Interactive features (JavaScript)
1. Floating bubbles in the background that **pop when clicked**
2. **Project filter** buttons on the home page (All / HTML-CSS / JavaScript / …)
3. **Contact form validation** with friendly inline messages
4. **Mobile menu** toggle for small screens
5. A little taskbar-style **clock** in the footer (retro touch)

## Wireframes (text versions of the paper sketches)

### Home
```
+--------------------------------------------------+
| (logo) Name          Home  Résumé  Contact       |  <- glass nav bar
+--------------------------------------------------+
|   ( avatar )   Hi, I'm ____                      |
|                Aspiring web developer...         |
|                [ View projects ] [ Contact me ]  |  <- hero
+--------------------------------------------------+
|  About me (glass panel, short paragraph)         |
+--------------------------------------------------+
|  Projects   [All] [HTML/CSS] [JS] [Python]       |
|  +--------+ +--------+ +--------+                |
|  | card   | | card   | | card   |                |  <- grid, wraps
|  +--------+ +--------+ +--------+                |
+--------------------------------------------------+
|  footer: links            clock 12:34 PM         |
+--------------------------------------------------+
```

### Résumé
```
+--------------------------------------------------+
| nav                                              |
+--------------------------------------------------+
|  Résumé                           [ Print ]      |
|  +-- Skills --------+  +-- Experience -------+   |
|  | skill bars       |  | timeline items      |   |
|  +------------------+  +---------------------+   |
|  +-- Education / Courses ----------------------+ |
+--------------------------------------------------+
```

### Contact
```
+--------------------------------------------------+
| nav                                              |
+--------------------------------------------------+
|  Get in touch                                    |
|  +-- form ----------------+  +-- elsewhere ---+  |
|  | Name   [__________]    |  | Email          |  |
|  | Email  [__________]    |  | GitHub         |  |
|  | Msg    [__________]    |  | LinkedIn       |  |
|  |          [ Send ]      |  +----------------+  |
|  +------------------------+                      |
+--------------------------------------------------+
```

## Responsive plan
- Desktop: multi-column grids
- Tablet (≤ 900px): two columns become one where needed
- Phone (≤ 600px): nav collapses into a menu button; everything stacks

## Build order (kanban)
1. Plan ✅ → 2. Wireframe ✅ → 3. Create files → 4. Git → 5. Home page →
6. Contact page (+ Résumé) → 7. Style → 8. JavaScript → 9. Responsive → 10. GitHub Pages
