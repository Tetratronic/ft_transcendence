
/** @type {import('tailwindcss').Config} */

module.exports = {
  content: [
    "./app/**/*.{js,jsx,ts,tsx}",
    "./pages/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",

  ],
  darkMode: 'class',
  theme: {
    extend: {
      // ===== COLORS =====
      colors: {
        // Backgrounds
       primary: 'var(--color-primary)',
        secondary: 'var(--color-secondary)',
        background: 'var(--color-background)',
        text: 'var(--color-text)',
        'bg': '#0a0c10',
        'surface': '#111419',
        'surface-elevated': '#181c24',
        'surface-hover': '#1e222c',
        
        // Text
        'fg': '#ede8e2',
        'fg-secondary': '#8a8580',
        'fg-muted': '#5a5550',
        
        // Accent
        'accent': '#d4a574',
        'accent-hover': '#e0b88a',
        'accent-dim': '#2a2018',
        
        // Borders
        'border': '#2a2e36',
        'border-strong': '#3a3e46',
        
        // Status
        'success': '#5bb8a0',
        'warning': '#d4b874',
        'error': '#c45a5a',
        'info': '#6a9fd4',
      },
      
      // ===== TYPOGRAPHY =====
      fontFamily: {
        'display': ['Charter', 'Georgia', 'Times New Roman', 'serif'],
        'body': ['Inter', 'Segoe UI', 'system-ui', '-apple-system', 'sans-serif'],
        'mono': ['JetBrains Mono', 'Fira Code', 'Consolas', 'monospace'],
      },
      
      fontSize: {
        'xs': ['0.75rem', '1rem'],
        'sm': ['0.8125rem', '1.25rem'],
        'base': ['0.9375rem', '1.5rem'],
        'md': ['1rem', '1.5rem'],
        'lg': ['1.125rem', '1.75rem'],
        'xl': ['1.5rem', '2rem'],
        '2xl': ['2rem', '2.5rem'],
        '3xl': ['2.5rem', '3rem'],
        '4xl': ['3.5rem', '4rem'],
      },
      
      fontWeight: {
        'regular': '400',
        'medium': '500',
        'semibold': '600',
        'bold': '700',
      },
      
      // ===== SPACING =====
      spacing: {
        '1': '4px',
        '2': '8px',
        '3': '12px',
        '4': '16px',
        '5': '20px',
        '6': '24px',
        '8': '32px',
        '10': '40px',
        '12': '48px',
        '16': '64px',
        '20': '80px',
        '24': '96px',
        '32': '128px',
      },
      
      // ===== BORDER RADIUS =====
      borderRadius: {
        'sm': '4px',
        'md': '8px',
        'lg': '12px',
        'xl': '16px',
        'full': '9999px',
      },
      
      // ===== SHADOWS =====
      boxShadow: {
        'sm': '0 1px 2px rgba(0,0,0,0.3)',
        'md': '0 4px 12px rgba(0,0,0,0.4)',
        'lg': '0 8px 24px rgba(0,0,0,0.5)',
        'glow': '0 0 20px rgba(212, 165, 116, 0.15)',
      },
      
      // ===== LAYOUT =====
      screens: {
        'sm': '640px',
        'md': '768px',
        'lg': '1024px',
        'xl': '1280px',
      },
      
      maxWidth: {
        'content': '1200px',
      },
      
      // ===== SIDEBAR WIDTH =====
      width: {
        'sidebar': '240px',
      },
    },
  },
  plugins: [],
}