import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const supabaseUrl = env.VITE_SUPABASE_URL

  return {
    plugins: [react()],
    server: {
      proxy: {
        '/nanobanana': {
          target: 'https://api.nanobanana.ai',
          changeOrigin: true,
          secure: true,
          rewrite: (path) => path.replace(/^\/nanobanana/, ''),
        },
        ...(supabaseUrl
          ? {
              '/_fn': {
                target: `${supabaseUrl}/functions/v1`,
                changeOrigin: true,
                secure: true,
                rewrite: (path) => path.replace(/^\/_fn/, ''),
              },
            }
          : {}),
      },
    },
  }
})
