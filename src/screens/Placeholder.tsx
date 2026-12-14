/* 아직 만들지 않은 화면 자리 */
export default function Placeholder({ title }: { title: string }) {
  return (
    <main
      style={{
        maxWidth: 'var(--content-max)',
        margin: '0 auto',
        padding: 'calc(var(--safe-top) + var(--space-8)) var(--screen-padding)',
      }}
    >
      <h1 style={{ fontFamily: 'var(--font-serif)', fontSize: 'var(--text-2xl)', fontWeight: 500 }}>{title}</h1>
      <p style={{ color: 'var(--ink-2)', fontSize: 'var(--text-sm)', marginTop: 'var(--space-2)' }}>
        이 화면은 다음 단계에서 만들어요.
      </p>
    </main>
  )
}
