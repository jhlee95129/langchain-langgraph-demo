import Link from "next/link"

const examples = [
  {
    href: "/langchain",
    title: "LangChain: LCEL Chain",
    description: "번역 체인 (스트리밍)",
    concepts: [
      "ChatAnthropic (모델)",
      "ChatPromptTemplate (프롬프트)",
      "StringOutputParser (파서)",
      ".pipe() 체인 연결",
      ".stream() 스트리밍",
    ],
    flow: "Input → [Prompt] → [Model] → [Parser] → Output",
  },
  {
    href: "/langgraph",
    title: "LangGraph: Workflow Graph",
    description: "콘텐츠 리뷰 파이프라인 (조건부 분기)",
    concepts: [
      "Annotation.Root (State 정의)",
      "Node (상태 변환 함수)",
      "Edge (노드 연결)",
      "Conditional Edge (조건부 분기)",
      ".compile() 그래프 컴파일",
    ],
    flow: "START → [Analyze] → score? → [Revise]/[Approve] → END",
  },
]

export default function Page() {
  return (
    <div className="flex min-h-svh p-6">
      <div className="flex max-w-xl min-w-0 flex-col gap-6 text-sm">
        <div>
          <h1 className="text-xl font-semibold">LangChain & LangGraph</h1>
          <p className="mt-1 text-muted-foreground">
            핵심 개념을 코드로 이해하는 두 가지 예제
          </p>
        </div>

        <div className="flex flex-col gap-4">
          {examples.map((ex) => (
            <Link
              key={ex.href}
              href={ex.href}
              className="group rounded-lg border p-4 transition-colors hover:border-foreground/20 hover:bg-muted/50"
            >
              <div className="font-medium group-hover:underline">
                {ex.title}
              </div>
              <div className="mt-1 text-muted-foreground">{ex.description}</div>
              <div className="mt-3 rounded bg-muted px-3 py-1.5 font-mono text-xs">
                {ex.flow}
              </div>
              <ul className="mt-3 flex flex-wrap gap-2">
                {ex.concepts.map((c) => (
                  <li
                    key={c}
                    className="rounded border px-2 py-0.5 text-xs text-muted-foreground"
                  >
                    {c}
                  </li>
                ))}
              </ul>
            </Link>
          ))}
        </div>

        <div className="font-mono text-xs text-muted-foreground">
          (Press <kbd>d</kbd> to toggle dark mode)
        </div>
      </div>
    </div>
  )
}
