"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"

interface ReviewResult {
  analysis: string
  score: number
  revisedText: string | null
  finalOutput: string
  executedNodes: string[]
  path: string
}

function NodeCard({
  title,
  content,
  executed,
  skipped,
}: {
  title: string
  content: string | null
  executed: boolean
  skipped: boolean
}) {
  return (
    <div
      className={`rounded-lg border p-3 text-sm transition-colors ${
        executed
          ? "border-green-500/50 bg-green-50 dark:bg-green-950/20"
          : skipped
            ? "border-dashed opacity-40"
            : "border-muted"
      }`}
    >
      <div className="mb-1 flex items-center gap-2 text-xs font-medium">
        {executed && <span className="text-green-600">●</span>}
        {skipped && <span className="text-muted-foreground">○ skipped</span>}
        {title}
      </div>
      {content && (
        <div className="whitespace-pre-wrap text-xs text-muted-foreground">
          {content}
        </div>
      )}
    </div>
  )
}

export default function LangGraphPage() {
  const [text, setText] = useState("")
  const [result, setResult] = useState<ReviewResult | null>(null)
  const [isLoading, setIsLoading] = useState(false)

  async function handleReview() {
    if (!text.trim()) return

    setResult(null)
    setIsLoading(true)

    const response = await fetch("/api/langgraph", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
    })

    const data = await response.json()
    setResult(data)
    setIsLoading(false)
  }

  const executed = result?.executedNodes ?? []

  return (
    <div className="mx-auto flex min-h-svh max-w-2xl flex-col gap-6 p-6">
      <div>
        <a href="/" className="text-sm text-muted-foreground hover:underline">
          &larr; Back
        </a>
        <h1 className="mt-2 text-xl font-semibold">
          LangGraph: Content Review Pipeline
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          State, Node, Edge, Conditional Edge를 사용한 워크플로우 그래프
        </p>
      </div>

      {/* 그래프 다이어그램 */}
      <div className="rounded-lg border bg-muted/50 p-4 font-mono text-xs">
        <div className="text-muted-foreground">Graph Flow:</div>
        <div className="mt-2 flex flex-col gap-1">
          <div>START → [analyze] ──score ≥ 7──→ [approve] → END</div>
          <div>
            {"                  "}└──score {"<"} 7──→ [revise] → [approve] → END
          </div>
        </div>
      </div>

      {/* 입력 영역 */}
      <div className="flex flex-col gap-3">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="리뷰할 텍스트를 입력하세요... (영문 추천 — 품질 분석이 더 정확합니다)"
          className="min-h-[120px] resize-none rounded-lg border bg-background p-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />
        <Button
          onClick={handleReview}
          disabled={isLoading || !text.trim()}
        >
          {isLoading ? "리뷰 중..." : "리뷰 시작"}
        </Button>
      </div>

      {/* 결과: 노드별 시각화 */}
      {(result || isLoading) && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center gap-2 text-sm font-medium">
            실행 결과
            {result && (
              <span className="rounded bg-muted px-2 py-0.5 font-mono text-xs">
                {result.path}
              </span>
            )}
          </div>

          {isLoading && (
            <div className="animate-pulse text-sm text-muted-foreground">
              그래프 실행 중... (analyze → route → ...)
            </div>
          )}

          {result && (
            <div className="flex flex-col gap-3">
              {/* Analyze 노드 */}
              <NodeCard
                title={`analyze (score: ${result.score}/10)`}
                content={result.analysis}
                executed={executed.includes("analyze")}
                skipped={false}
              />

              {/* Revise 노드 */}
              <NodeCard
                title="revise"
                content={result.revisedText}
                executed={executed.includes("revise")}
                skipped={!executed.includes("revise")}
              />

              {/* Approve 노드 */}
              <NodeCard
                title="approve"
                content={result.finalOutput}
                executed={executed.includes("approve")}
                skipped={false}
              />
            </div>
          )}
        </div>
      )}

      {/* Chain vs Graph 비교 */}
      <div className="rounded-lg border p-4">
        <h2 className="mb-2 text-sm font-medium">Chain vs Graph</h2>
        <pre className="overflow-x-auto rounded bg-muted p-3 text-xs leading-relaxed">
          {`LangChain (선형 체인):
  Input → [A] → [B] → [C] → Output
  - 항상 같은 순서로 실행
  - 단순 변환, Q&A에 적합

LangGraph (워크플로우 그래프):
  START → [A] ──조건──→ [B] → [D] → END
                └──────→ [C] → [D] → END
  - 조건에 따라 다른 경로
  - 공유 State로 노드 간 데이터 전달
  - 복잡한 워크플로우, 에이전트에 적합`}
        </pre>
      </div>

      {/* 핵심 코드 */}
      <div className="rounded-lg border p-4">
        <h2 className="mb-2 text-sm font-medium">핵심 코드</h2>
        <pre className="overflow-x-auto rounded bg-muted p-3 text-xs leading-relaxed">
          {`// 1. State 정의 (그래프 전체에서 공유)
const ReviewState = Annotation.Root({
  originalText: Annotation<string>,
  analysis: Annotation<string>,
  score: Annotation<number>,
  revisedText: Annotation<string>,
  finalOutput: Annotation<string>,
})

// 2. 노드 = (state) => Partial<state>
async function analyzeNode(state) { ... }
async function reviseNode(state) { ... }
async function approveNode(state) { ... }

// 3. 조건부 라우팅 함수
function route(state) {
  return state.score < 7 ? "revise" : "approve"
}

// 4. 그래프 구성
const graph = new StateGraph(ReviewState)
  .addNode("analyze", analyzeNode)
  .addNode("revise", reviseNode)
  .addNode("approve", approveNode)
  .addEdge(START, "analyze")
  .addConditionalEdges("analyze", route)
  .addEdge("revise", "approve")
  .addEdge("approve", END)
  .compile()

// 5. 실행
const result = await graph.invoke({ originalText: text })`}
        </pre>
      </div>
    </div>
  )
}
