import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import laravel from 'laravel-vite-plugin';
import { networkInterfaces } from 'node:os';
import { defineConfig } from 'vite';

/**
 * IP de esta computadora en la red local (Wi-Fi/Ethernet), para abrir la app desde otro dispositivo.
 * Se ignoran adaptadores virtuales (WSL, VirtualBox, Docker…). Se puede forzar con VITE_DEV_HOST=192.168.x.x
 */
function lanAddress() {
    if (process.env.VITE_DEV_HOST) return process.env.VITE_DEV_HOST;
    const candidates = Object.entries(networkInterfaces())
        .filter(([name]) => !/vethernet|virtualbox|vmware|docker|wsl|loopback/i.test(name))
        .flatMap(([, addresses]) => addresses ?? [])
        .filter((a) => a.family === 'IPv4' && !a.internal && !a.address.startsWith('192.168.56.'))
        .map((a) => a.address);
    return candidates.find((ip) => ip.startsWith('192.168.')) ?? candidates[0] ?? 'localhost';
}

// `npm run dev -- --host`: expone Vite en la red local.
const shareOnNetwork = process.argv.includes('--host');
const lanIp = shareOnNetwork ? lanAddress() : null;

if (lanIp) {
    console.log(`\n  📱 Desde otro dispositivo abre: http://${lanIp}:8000  (con php artisan serve --host=0.0.0.0 --port=8000)\n`);
}

export default defineConfig({
    plugins: [
        laravel({
            input: ['resources/css/app.css', 'resources/js/app.tsx'],
            ssr: 'resources/js/ssr.jsx',
            refresh: true,
        }),
        react(),
        tailwindcss(),
    ],
    esbuild: {
        jsx: 'automatic',
    },
    server: lanIp
        ? {
              host: '0.0.0.0',
              // Los assets y la recarga en caliente se anuncian con la IP de la red, no con 0.0.0.0.
              hmr: { host: lanIp },
              // Permite que la página servida desde http://IP:8000 cargue los assets de Vite.
              cors: true,
          }
        : undefined,
});
