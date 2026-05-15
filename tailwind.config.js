/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./app/**/*.{js,ts,jsx,tsx}', './components/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        // The Aperture palette: warm cream paper, ink black, single amber accent
        ink: {
          50: '#faf7f2',   // page background — warm cream
          100: '#f0ebe0',  // card surfaces
          200: '#d9d2c4',  // dividers
          400: '#7a7264',  // muted text
          600: '#3a342b',  // body text
          900: '#1a1612',  // near-black headings
        },
        amber: {
          400: '#d4a44a',  // primary accent — burnished brass
          500: '#b8862a',  // hover state
          600: '#8a6420',  // pressed
        },
        sage: '#5a6b4f',   // success
        rust: '#9c4a3a',   // error
      },
      fontFamily: {
        display: ['Fraunces', 'Georgia', 'serif'],
        sans: ['Instrument Sans', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      letterSpacing: {
        tightest: '-0.04em',
      },
    },
  },
  plugins: [],
};
