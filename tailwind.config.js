/** @type {import('tailwindcss').Config} */
module.exports = {
  // Required for NativeWind colorScheme.set() (app theme toggle). Default 'media' throws on web.
  darkMode: 'class',
  content: ['./App.tsx', './src/**/*.{js,jsx,ts,tsx}'],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        canvas: '#F0F2F5',
        surface: '#FFFFFF',
        border: '#E9EDEF',
        primary: '#008069',
        'primary-pressed': '#006653',
        'primary-tint': '#D9FDD3',
        'primary-soft': '#E7F8F2',
        success: '#15803D',
        warning: '#B45309',
        danger: '#C81E1E',
        ink: '#111B21',
        secondary: '#54656F',
        muted: '#8696A0',
        'jeenu-primary': '#008069',
        'jeenu-deep': '#006653',
        'jeenu-live': '#25D366',
        'jeenu-bubble': '#D9FDD3',
        'jeenu-chatbg': '#EFEAE2',
        'jeenu-canvas': '#F0F2F5',
        'jeenu-hot': '#B45309',
        'jeenu-mint': '#E7F8F2',
        'jeenu-tick': '#53BDEB'
      },
      fontFamily: {
        sans: ['Inter_400Regular'],
        'sans-medium': ['Inter_500Medium'],
        'sans-semibold': ['Inter_600SemiBold'],
        'sans-bold': ['Inter_700Bold'],
        heading: ['Inter_600SemiBold'],
        'heading-bold': ['Inter_700Bold']
      }
    }
  },
  plugins: []
};
