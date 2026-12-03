/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      gridTemplateColumns: {
        '16': 'repeat(16, minmax(0, 1fr))',
      },
      colors: {
        love: {
          midnight: '#101323',
          darkPurple: '#21162F',
          secondaryPurple: '#55306F',
          softPink: '#F49AC2',
          pink: '#FF79B7',
          violet: '#8B5CF6',
          deepViolet: '#5125A8',
          gold: '#E9C77B',
          cream: '#FFF4EB',
        }
      },
      fontFamily: {
        // Keep 'cinzel' alias mapped to crisp 16-bit pixel display font so all classes stay retro-consistent
        cinzel: ['"Press Start 2P"', '"Silkscreen"', 'monospace'],
        'pixel-display': ['"Press Start 2P"', '"Silkscreen"', 'monospace'],
        'pixel-ui': ['"Silkscreen"', '"Press Start 2P"', 'monospace'],
        'pixel-body': ['"VT323"', '"Silkscreen"', 'monospace'],
        sans: ['"Silkscreen"', '"VT323"', 'monospace'],
      },
      boxShadow: {
        'love-glow': '0 0 0 2px #FF79B7, 4px 4px 0 0 #101323',
        'violet-glow': '0 0 0 2px #8B5CF6, 4px 4px 0 0 #101323',
        'gold-glow': '0 0 0 2px #E9C77B, 4px 4px 0 0 #101323',
        'pixel-window': 'inset 0 0 0 2px #55306F, 0 0 0 2px #101323, 0 0 0 4px #FFF4EB, 6px 6px 0 4px rgba(10, 12, 24, 0.9)',
        'pixel-window-pink': 'inset 0 0 0 2px #55306F, 0 0 0 2px #101323, 0 0 0 4px #FF79B7, 6px 6px 0 4px rgba(10, 12, 24, 0.95)',
        'pixel-window-gold': 'inset 0 0 0 2px #55306F, 0 0 0 2px #101323, 0 0 0 4px #E9C77B, 6px 6px 0 4px rgba(10, 12, 24, 0.95)',
        'card-soft': '0 4px 0 0 #101323, inset 0 0 0 2px rgba(244, 154, 194, 0.25)',
        'card-active': '0 0 0 2px #FF79B7, 4px 4px 0 0 #101323',
      },
      animation: {
        'float-slow': 'pixelBob 1.2s steps(2, end) infinite',
        'float-reverse': 'pixelBobRev 1.4s steps(2, end) infinite',
        'pulse-glow': 'pixelBlink 1s steps(2, end) infinite',
        'shimmer': 'shimmer 2.5s steps(8, end) infinite',
        'staff-sparkle': 'pixelBlink 0.8s steps(2, end) infinite',
      },
      keyframes: {
        pixelBob: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-4px)' },
        },
        pixelBobRev: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(4px)' },
        },
        pixelBlink: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.45' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      }
    },
  },
  plugins: [],
}
