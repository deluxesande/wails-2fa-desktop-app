/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./src/**/*.{js,ts,jsx,tsx}",
    "./index.html",
  ],
  theme: {
    extend: {
      keyframes: {
        "card-in": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "pop-in": {
          from: { opacity: "0", transform: "scale(.96) translateY(-3px)" },
          to: { opacity: "1", transform: "scale(1) translateY(0)" },
        },
        "modal-in": {
          from: { opacity: "0", transform: "translateY(12px) scale(.98)" },
          to: { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        "toast-in": {
          from: { opacity: "0", transform: "translate(-50%, 8px)" },
          to: { opacity: "1", transform: "translate(-50%, 0)" },
        },
      },
      animation: {
        "card-in": "card-in 380ms cubic-bezier(.2,.8,.2,1) both",
        "pop-in": "pop-in 140ms ease both",
        "modal-in": "modal-in 220ms cubic-bezier(.2,.8,.2,1) both",
        "toast-in": "toast-in 220ms cubic-bezier(.2,.8,.2,1) both",
      },
    },
  },
  plugins: [],
}
