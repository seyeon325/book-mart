import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base를 상대 경로로 두면 GitHub Pages의 어떤 저장소 이름에서도 그대로 동작한다.
// 라우팅은 HashRouter를 쓰므로 404 리다이렉트 설정이 필요 없다.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { port: 5173 },
})
