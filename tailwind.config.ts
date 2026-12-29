import type { Config } from "tailwindcss";
const config: Config = { content: ["./app/**/*.{js,ts,jsx,tsx,mdx}"], theme: { extend: { colors: { ink:"#29243b", lavender:"#eee9ff", lilac:"#8d79c8", cream:"#fbf9ff" }, boxShadow: { soft:"0 18px 60px rgba(63,48,105,.10)" } } }, plugins: [] };
export default config;