/* 기본 질문 모음 — 6개 카테고리, 카테고리마다 10개.
   여기에 더해 사용자가 직접 넣은 질문(myQuestions)도 같이 보여 줍니다. */
import type { Question } from '../types'

export const questions: Question[] = [
  /* 자기 탐구 */
  { id: 'q-self-1', category: '자기 탐구', text: '요즘 나를 가장 오래 붙잡는 생각은 무엇인가요?' },
  { id: 'q-self-2', category: '자기 탐구', text: '남들은 모르지만 내가 꽤 아끼는 나의 습관이 있나요?' },
  { id: 'q-self-3', category: '자기 탐구', text: '오늘의 나를 한 단어로 부른다면 무엇일까요?' },
  { id: 'q-self-4', category: '자기 탐구', text: '나는 무엇을 할 때 시간이 가는 줄 모르나요?' },
  { id: 'q-self-5', category: '자기 탐구', text: '남에게는 쉽게 권하면서 나에게는 잘 못 해 주는 것이 있나요?' },
  { id: 'q-self-6', category: '자기 탐구', text: '요즘 가장 자주 미루는 일은 무엇인가요? 왜 미루고 있을까요?' },
  { id: 'q-self-7', category: '자기 탐구', text: '혼자 있을 때의 나와 사람들 앞의 나는 어디가 다른가요?' },
  { id: 'q-self-8', category: '자기 탐구', text: '내가 쉽게 양보하지 못하는 것은 무엇인가요?' },
  { id: 'q-self-9', category: '자기 탐구', text: '오늘 하루 중 다시 떠올리고 싶은 장면이 있나요?' },
  { id: 'q-self-10', category: '자기 탐구', text: '나를 잘 설명하는 물건 하나를 고른다면?' },

  /* 감정과 관계 */
  { id: 'q-rel-1', category: '감정과 관계', text: '최근에 누군가에게 하지 못한 말이 있나요?' },
  { id: 'q-rel-2', category: '감정과 관계', text: '요즘 나를 편안하게 해 주는 사람은 누구인가요?' },
  { id: 'q-rel-3', category: '감정과 관계', text: '오늘 가장 오래 머문 감정은 무엇이었나요?' },
  { id: 'q-rel-4', category: '감정과 관계', text: '최근에 서운했던 일을 지금 다시 보면 어떤가요?' },
  { id: 'q-rel-5', category: '감정과 관계', text: '누군가에게 고맙다고 말하고 싶은데 아직 못 한 일이 있나요?' },
  { id: 'q-rel-6', category: '감정과 관계', text: '나는 화가 날 때 보통 어떻게 하나요?' },
  { id: 'q-rel-7', category: '감정과 관계', text: '가까운 사이일수록 더 어려워지는 말이 있나요?' },
  { id: 'q-rel-8', category: '감정과 관계', text: '요즘 내 기분을 가장 크게 흔드는 건 무엇인가요?' },
  { id: 'q-rel-9', category: '감정과 관계', text: '거리를 두기로 한 관계가 있다면, 그 이유는 무엇이었나요?' },
  { id: 'q-rel-10', category: '감정과 관계', text: '오늘 누군가에게 받은 작은 다정함이 있었나요?' },

  /* 철학적 사유 */
  { id: 'q-phil-1', category: '철학적 사유', text: '좋은 하루와 의미 있는 하루는 같은 걸까요?' },
  { id: 'q-phil-2', category: '철학적 사유', text: '변하지 않는 나라는 게 있을까요?' },
  { id: 'q-phil-3', category: '철학적 사유', text: '안다는 것과 이해한다는 것은 어떻게 다를까요?' },
  { id: 'q-phil-4', category: '철학적 사유', text: '기억나지 않는 일도 나의 일부일까요?' },
  { id: 'q-phil-5', category: '철학적 사유', text: '선택하지 않은 길도 내 삶의 일부일까요?' },
  { id: 'q-phil-6', category: '철학적 사유', text: '자유롭다는 건 어떤 상태일까요?' },
  { id: 'q-phil-7', category: '철학적 사유', text: '누구에게도 보이지 않는 노력에도 의미가 있을까요?' },
  { id: 'q-phil-8', category: '철학적 사유', text: '시간이 지나면 괜찮아진다는 말은 사실일까요?' },
  { id: 'q-phil-9', category: '철학적 사유', text: '나는 무엇을 근거로 옳고 그름을 판단하나요?' },
  { id: 'q-phil-10', category: '철학적 사유', text: '끝이 있다는 사실은 지금을 어떻게 바꾸나요?' },

  /* 자유로운 글쓰기 */
  { id: 'q-free-1', category: '자유로운 글쓰기', text: '지금 창밖에 보이는 것을 그대로 적어 보세요.' },
  { id: 'q-free-2', category: '자유로운 글쓰기', text: '오늘 들은 소리 중 하나를 골라 적어 보세요.' },
  { id: 'q-free-3', category: '자유로운 글쓰기', text: '오늘 마신 것의 맛을 설명해 보세요.' },
  { id: 'q-free-4', category: '자유로운 글쓰기', text: '지금 손에 닿는 것 하나를 골라 묘사해 보세요.' },
  { id: 'q-free-5', category: '자유로운 글쓰기', text: '오늘을 한 문장으로 끝내 보세요.' },
  { id: 'q-free-6', category: '자유로운 글쓰기', text: '머릿속에 맴도는 문장을 그냥 적어 보세요.' },
  { id: 'q-free-7', category: '자유로운 글쓰기', text: '요즘 자주 가는 길을 떠올리며 적어 보세요.' },
  { id: 'q-free-8', category: '자유로운 글쓰기', text: '오늘 처음 본 것을 하나 적어 보세요.' },
  { id: 'q-free-9', category: '자유로운 글쓰기', text: '지금 기분을 색으로 적는다면 무슨 색인가요?' },
  { id: 'q-free-10', category: '자유로운 글쓰기', text: '아무에게도 보여 주지 않을 한 줄을 적어 보세요.' },

  /* 사고 실험과 상상 */
  { id: 'q-imag-1', category: '사고 실험과 상상', text: '하루 동안 아무도 나를 기억하지 못한다면 무엇을 하고 싶나요?' },
  { id: 'q-imag-2', category: '사고 실험과 상상', text: '10년 전의 나에게 편지 한 줄을 보낼 수 있다면?' },
  { id: 'q-imag-3', category: '사고 실험과 상상', text: '내일 하루가 통째로 비었다면 어떻게 쓸 건가요?' },
  { id: 'q-imag-4', category: '사고 실험과 상상', text: '내 삶이 책이라면 지금은 몇 장쯤일까요?' },
  { id: 'q-imag-5', category: '사고 실험과 상상', text: '딱 한 가지 능력을 얻는다면 무엇을 고를까요? 왜요?' },
  { id: 'q-imag-6', category: '사고 실험과 상상', text: '다른 도시에서 눈을 뜬다면 첫날 무엇을 할까요?' },
  { id: 'q-imag-7', category: '사고 실험과 상상', text: '누군가 내 하루를 대신 산다면 무엇을 가장 먼저 알려 줄까요?' },
  { id: 'q-imag-8', category: '사고 실험과 상상', text: '다시 처음부터 배울 수 있다면 무엇을 배우고 싶나요?' },
  { id: 'q-imag-9', category: '사고 실험과 상상', text: '내 기억 중 하나만 평생 남는다면 어떤 것이면 좋을까요?' },
  { id: 'q-imag-10', category: '사고 실험과 상상', text: '20년 뒤의 내가 지금의 나를 본다면 무슨 말을 할까요?' },

  /* 성장과 변화 */
  { id: 'q-grow-1', category: '성장과 변화', text: '1년 전과 비교해 생각이 바뀐 것이 하나 있다면?' },
  { id: 'q-grow-2', category: '성장과 변화', text: '요즘 천천히 배우고 있는 것은 무엇인가요?' },
  { id: 'q-grow-3', category: '성장과 변화', text: '예전에는 어려웠는데 지금은 쉬워진 일이 있나요?' },
  { id: 'q-grow-4', category: '성장과 변화', text: '최근에 그만두기로 한 것이 있나요?' },
  { id: 'q-grow-5', category: '성장과 변화', text: '실수에서 배운 것 중 아직 기억나는 게 있나요?' },
  { id: 'q-grow-6', category: '성장과 변화', text: '요즘 나를 가장 많이 자라게 한 일은 무엇인가요?' },
  { id: 'q-grow-7', category: '성장과 변화', text: '한때 중요했지만 지금은 아닌 것이 있나요?' },
  { id: 'q-grow-8', category: '성장과 변화', text: '다음 계절에는 무엇을 조금 다르게 해 보고 싶나요?' },
  { id: 'q-grow-9', category: '성장과 변화', text: '칭찬받고 싶은 나의 변화가 있다면 무엇인가요?' },
  { id: 'q-grow-10', category: '성장과 변화', text: '지금 버티고 있는 일은 나중에 어떤 의미가 될까요?' },
]

/* 날짜마다 같은 질문이 나오도록 (오늘 열어도, 다시 열어도 같은 질문) */
export function questionIndexForDate(date: Date, total = questions.length): number {
  const dayNumber = Math.floor(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000,
  )
  return ((dayNumber % total) + total) % total
}
