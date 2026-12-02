/** @type {import('tailwindcss').Config} */

// 3marh visual identity — "Bento"
// Calm off-white canvas, white cards, bold black type, black primary actions,
// one violet accent ("iris") and soft pastel tiles.
// Iris replaces Tailwind's blue and indigo so every existing accent class follows it;
// slate becomes a warm neutral grey.
const iris = {
    50: '#f2f1ff',
    100: '#e6e4ff',
    200: '#cfcaff',
    300: '#ada5ff',
    400: '#8a79fd',
    500: '#6e58f7',
    600: '#5b3ded',
    700: '#4d2fd1',
    800: '#3f29a9',
    900: '#352685',
    950: '#20154f',
};

const ink = {
    50: '#f7f7f5',
    100: '#efefec',
    200: '#e4e4e0',
    300: '#cfcfca',
    400: '#a3a39d',
    500: '#76766f',
    600: '#575752',
    700: '#3f3f3b',
    800: '#292927',
    900: '#1a1a19',
    950: '#0e0e0d',
};

const sand = {
    50: '#fcf8ef',
    100: '#f8eed8',
    200: '#f0dcae',
    300: '#e6c47c',
    400: '#dcab52',
    500: '#d39437',
    600: '#bb772d',
    700: '#9b5a29',
    800: '#7f4828',
    900: '#683c24',
    950: '#3b1e10',
};

export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
        "./pages/**/*.{js,ts,jsx,tsx}",
        "./components/**/*.{js,ts,jsx,tsx}",
        "./*.{js,ts,jsx,tsx}"
    ],
    darkMode: 'class',
    theme: {
        extend: {
            fontFamily: {
                sans: ['"IBM Plex Sans Arabic"', 'Cairo', 'sans-serif'],
                cairo: ['Cairo', 'sans-serif'],
                display: ['"Readex Pro"', 'Cairo', 'sans-serif'],
                inter: ['Inter', 'sans-serif'],
            },
            colors: {
                blue: iris,
                indigo: iris,
                slate: ink,
                primary: iris,
                iris,
                sand,
                mint: '#d9f2e3',
                lilac: '#e7e2ff',
                peach: '#ffe3d6',
                lemon: '#f6efc2',
                sky: '#dcecfb',
            },
            boxShadow: {
                soft: '0 1px 2px rgba(14, 14, 13, 0.04), 0 6px 20px -12px rgba(14, 14, 13, 0.10)',
                lift: '0 2px 4px rgba(14, 14, 13, 0.04), 0 18px 40px -20px rgba(14, 14, 13, 0.25)',
                glow: '0 10px 28px -12px rgba(14, 14, 13, 0.45)',
            },
            transitionTimingFunction: {
                'out-expo': 'cubic-bezier(0.16, 1, 0.3, 1)',
                'out-quart': 'cubic-bezier(0.25, 1, 0.5, 1)',
            },
            animation: {
                'fade-in': 'fadeIn 0.4s cubic-bezier(0.25, 1, 0.5, 1) backwards',
                'slide-up': 'slideUp 0.55s cubic-bezier(0.16, 1, 0.3, 1) backwards',
                'scale-in': 'scaleIn 0.32s cubic-bezier(0.16, 1, 0.3, 1) backwards',
            },
            keyframes: {
                fadeIn: {
                    '0%': { opacity: '0' },
                    '100%': { opacity: '1' },
                },
                slideUp: {
                    '0%': { opacity: '0', transform: 'translateY(16px)' },
                    '100%': { opacity: '1', transform: 'translateY(0)' },
                },
                scaleIn: {
                    '0%': { opacity: '0', transform: 'scale(0.96)' },
                    '100%': { opacity: '1', transform: 'scale(1)' },
                }
            }
        },
    },
    plugins: [],
}
