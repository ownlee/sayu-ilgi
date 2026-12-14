/*
  개인정보처리방침 (/privacy) — 구글 로그인 동의 화면에 연결할 수 있는 공개 페이지
*/
import { useNavigate } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import './friends.css'

export default function Privacy() {
  const navigate = useNavigate()
  return (
    <main className="share">
      <header className="share__top">
        <button type="button" className="share__back" aria-label="뒤로" onClick={() => navigate('/')}>
          <ChevronLeft size={24} strokeWidth={1.5} />
        </button>
      </header>
      <h1 className="share__title serif">개인정보처리방침</h1>
      <p className="share__note">시행일 2026년 12월 14일</p>

      <section className="share__block">
        <h2 className="eyebrow">기기 안에만 있는 것</h2>
        <p className="share__lead">
          기록, 문장, 책, AI 주석, 연결은 사용하는 기기의 브라우저 저장 공간에만 저장되고 서버로 보내지 않습니다.
        </p>
      </section>

      <section className="share__block">
        <h2 className="eyebrow">친구와 나누기를 쓸 때 서버에 저장되는 것</h2>
        <p className="share__lead">
          구글 로그인으로 받은 계정 식별자와 이름, 이메일 주소(로그인 확인용), 직접 '나누기'를 누른 글의 복사본,
          남긴 답글, 친구 관계와 초대 링크. 이 정보는 Supabase(서울 지역 서버)에 저장되며, 서로 친구가 된 사람에게만
          나눈 글과 답글이 보입니다. 이름 외의 정보는 친구에게 보이지 않습니다.
        </p>
      </section>

      <section className="share__block">
        <h2 className="eyebrow">쓰지 않는 것</h2>
        <p className="share__lead">광고, 판매, 제3자 제공에 쓰지 않습니다. 구글 계정에서는 이름과 이메일만 받습니다.</p>
      </section>

      <section className="share__block">
        <h2 className="eyebrow">지우기</h2>
        <p className="share__lead">
          나눈 글은 '거두기'로 언제든 지울 수 있고, 그 글의 답글도 함께 지워집니다. 계정과 서버의 모든 정보를
          지우고 싶으면 아래 주소로 요청해 주세요.
        </p>
        <p className="share__note">문의: 앱 운영자에게 구글 동의 화면의 지원 이메일로 연락</p>
      </section>
    </main>
  )
}
