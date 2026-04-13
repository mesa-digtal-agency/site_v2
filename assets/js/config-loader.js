/**
 * Config Loader - Reads config.json and applies theme settings
 * This is the core engine that makes the template configurable.
 * It loads config.json via the PHP API endpoint, then:
 *   1. Sets CSS custom properties (colors, fonts)
 *   2. Applies component variant classes
 *   3. Populates content sections
 *   4. Loads Google Fonts dynamically
 */

const ConfigLoader = (() => {
  let config = null;
  const listeners = [];

  /**
   * Fetch config from the PHP API (falls back to direct JSON fetch for static dev)
   */
  async function load() {
    try {
      // Try PHP API first, then fall back to direct JSON
      let response;
      try {
        response = await fetch('/api/get-config.php');
      } catch {
        response = await fetch('/config.json');
      }

      if (!response.ok) {
        // Fallback to direct JSON
        response = await fetch('/config.json');
      }

      config = await response.json();
      applyTheme();
      notifyListeners();
      return config;
    } catch (error) {
      console.error('Failed to load config:', error);
      return null;
    }
  }

  /**
   * Apply theme colors and fonts as CSS custom properties on :root
   */
  function applyTheme() {
    if (!config) return;

    const root = document.documentElement;
    const { colors, fonts } = config.theme;

    // Apply color variables
    if (colors) {
      root.style.setProperty('--color-primary', colors.primary);
      root.style.setProperty('--color-secondary', colors.secondary);
      root.style.setProperty('--color-accent', colors.accent);
      root.style.setProperty('--color-bg', colors.background);
      root.style.setProperty('--color-text', colors.text);
      if (colors.text_light) root.style.setProperty('--color-text-light', colors.text_light);
      if (colors.muted) root.style.setProperty('--color-muted', colors.muted);
    }

    // Apply font families
    if (fonts) {
      root.style.setProperty('--font-heading', `'${fonts.heading}', serif`);
      root.style.setProperty('--font-body', `'${fonts.body}', sans-serif`);
      loadGoogleFonts(fonts.heading, fonts.body);
    }

    // Apply button style classes to all .btn elements
    applyButtonStyle();

    // Apply navigation variant
    applyNavVariant();

    // Update meta / page title
    if (config.site && config.site.name) {
      document.title = config.site.name;
    }
  }

  /**
   * Dynamically load Google Fonts
   */
  function loadGoogleFonts(...fontNames) {
    const uniqueFonts = [...new Set(fontNames)].filter(Boolean);
    const families = uniqueFonts.map(f => f.replace(/ /g, '+')).join('&family=');
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?family=${families}:wght@300;400;500;600;700&display=swap`;

    // Remove old Google Fonts link if exists
    const existing = document.querySelector('link[data-gfonts]');
    if (existing) existing.remove();

    link.setAttribute('data-gfonts', 'true');
    document.head.appendChild(link);
  }

  /**
   * Apply the configured button style variant to all .btn elements
   */
  function applyButtonStyle() {
    const style = getComponentVariant('buttons');
    const classMap = {
      'rounded-pill': 'btn-style-rounded-pill',
      'sharp-rectangle': 'btn-style-sharp-rectangle',
      'outlined-ghost': 'btn-style-outlined-ghost',
      'underline-text': 'btn-style-underline-text'
    };
    const cls = classMap[style] || 'btn-style-rounded-pill';

    document.querySelectorAll('.btn').forEach(btn => {
      // Remove all btn-style- classes
      Object.values(classMap).forEach(c => btn.classList.remove(c));
      btn.classList.add(cls);
    });
  }

  /**
   * Apply navigation variant class to .navbar
   */
  function applyNavVariant() {
    const variant = getComponentVariant('navigation');
    const navbar = document.querySelector('.navbar');
    if (!navbar) return;

    const classMap = {
      'transparent-overlay': 'nav-transparent-overlay',
      'solid-sticky': 'nav-solid-sticky',
      'minimal-centered': 'nav-minimal-centered'
    };

    Object.values(classMap).forEach(c => navbar.classList.remove(c));
    navbar.classList.add(classMap[variant] || 'nav-transparent-overlay');
  }

  /**
   * Get a specific component variant setting
   */
  function getComponentVariant(component) {
    if (!config || !config.theme || !config.theme.components) return null;
    return config.theme.components[component] || null;
  }

  /**
   * Get the full config object
   */
  function getConfig() {
    return config;
  }

  /**
   * Get a nested config value by dot-notation path
   * e.g., get('content.hero.headline')
   */
  function get(path) {
    if (!config) return null;
    return path.split('.').reduce((obj, key) => obj && obj[key], config);
  }

  /**
   * Register a callback to be called when config is loaded
   */
  function onReady(callback) {
    if (config) {
      callback(config);
    } else {
      listeners.push(callback);
    }
  }

  function notifyListeners() {
    listeners.forEach(cb => cb(config));
    listeners.length = 0;
  }

  return { load, getConfig, get, getComponentVariant, applyButtonStyle, onReady };
})();
