import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './design/base.css'
import App from './app/App'

// 비교용: 주소 끝에 ?paper=cool 을 붙이면 블루그레이 바탕으로 보기
if (new URLSearchParams(location.search).get('paper') === 'cool') {
  document.documentElement.dataset.paper = 'cool'
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
