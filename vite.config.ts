import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

/*
  두 가지로 빌드한다.
  - 평소(아이폰에 설치해 쓰는 PWA): 파일을 나눠서 빌드 (빠름)
  - SINGLE=1 (아티팩트에 올릴 때): HTML 한 장에 전부 집어넣는다.
    아티팩트는 주소 구조가 달라서 /assets/... 같은 바깥 파일을 못 찾는 일이 있다.
*/
const single = process.env.SINGLE === '1'

export default defineConfig({
  base: './',
  plugins: [react(), ...(single ? [viteSingleFile()] : [])],
  build: single ? { assetsInlineLimit: 100_000_000, cssCodeSplit: false } : {},
})
