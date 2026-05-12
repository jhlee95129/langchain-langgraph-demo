import { ChatAnthropic } from "@langchain/anthropic"
import { Annotation, StateGraph, START, END } from "@langchain/langgraph"

// ============================================
// 1. STATE 정의
// ============================================
// State는 그래프의 모든 노드가 공유하는 데이터다.
// 각 노드는 State를 읽고, 변경할 필드만 반환한다.
export const ReviewState = Annotation.Root({
  // 사용자가 입력한 원본 텍스트
  originalText: Annotation<string>,

  // analyze 노드의 결과
  analysis: Annotation<string>,

  // analyze 노드가 부여한 1~10 점수
  score: Annotation<number>,

  // revise 노드의 결과 (점수가 낮을 때만 채워짐)
  revisedText: Annotation<string>,

  // 최종 승인 결과
  finalOutput: Annotation<string>,

  // 어떤 노드가 실행되었는지 추적 (UI 시각화용)
  // reducer: 기존 배열에 새 값을 합치는 방식으로 상태 업데이트
  executedNodes: Annotation<string[]>({
    reducer: (current, update) => [...current, ...update],
    default: () => [],
  }),
})

// 모든 노드가 공유하는 LLM 인스턴스
const model = new ChatAnthropic({
  model: "claude-sonnet-4-20250514",
  temperature: 0.3,
})

// ============================================
// 2. NODE 함수들
// ============================================
// 노드는 (state) => Partial<state> 형태의 함수다.
// 전체 state를 받고, 변경할 필드만 반환한다.

// Node 1: 텍스트 분석 + 점수 부여
async function analyzeNode(
  state: typeof ReviewState.State
): Promise<Partial<typeof ReviewState.State>> {
  const response = await model.invoke([
    {
      role: "system",
      content: `Analyze the following text for clarity, grammar, and tone.
Provide a brief analysis.
IMPORTANT: Your response must start with just a number (1-10) on the first line as the quality score.
The rest should be your analysis.`,
    },
    { role: "human", content: state.originalText },
  ])

  const text =
    typeof response.content === "string"
      ? response.content
      : response.content
          .filter((b): b is { type: "text"; text: string } => b.type === "text")
          .map((b) => b.text)
          .join("")

  const lines = text.split("\n")
  const score = parseInt(lines[0]) || 5
  const analysis = lines.slice(1).join("\n").trim()

  return {
    analysis,
    score,
    executedNodes: ["analyze"],
  }
}

// Node 2: 텍스트 수정 (점수가 낮을 때만 실행됨)
async function reviseNode(
  state: typeof ReviewState.State
): Promise<Partial<typeof ReviewState.State>> {
  const response = await model.invoke([
    {
      role: "system",
      content: `You are an editor. Revise the following text based on this analysis.
Make it clearer, fix grammar, and improve tone.

Analysis: ${state.analysis}`,
    },
    { role: "human", content: state.originalText },
  ])

  const text =
    typeof response.content === "string"
      ? response.content
      : response.content
          .filter((b): b is { type: "text"; text: string } => b.type === "text")
          .map((b) => b.text)
          .join("")

  return {
    revisedText: text,
    executedNodes: ["revise"],
  }
}

// Node 3: 최종 승인
async function approveNode(
  state: typeof ReviewState.State
): Promise<Partial<typeof ReviewState.State>> {
  const textToApprove = state.revisedText || state.originalText
  const prefix = state.revisedText
    ? `Revised and approved (original score: ${state.score}/10)`
    : `Approved as-is (score: ${state.score}/10)`

  return {
    finalOutput: `[${prefix}]\n\n${textToApprove}`,
    executedNodes: ["approve"],
  }
}

// ============================================
// 3. ROUTING 함수 (조건부 엣지용)
// ============================================
// 점수에 따라 다음 노드를 결정한다.
// 이것이 LangGraph의 핵심: 조건에 따라 다른 경로를 탄다.
function routeAfterAnalysis(
  state: typeof ReviewState.State
): "revise" | "approve" {
  return state.score < 7 ? "revise" : "approve"
}

// ============================================
// 4. GRAPH 구성
// ============================================
// StateGraph로 노드와 엣지를 정의하고 compile()한다.
//
// 그래프 흐름:
//   START → [analyze] ──score ≥ 7──→ [approve] → END
//                      └──score < 7──→ [revise] → [approve] → END
const workflow = new StateGraph(ReviewState)
  // 노드 추가: 이름과 함수를 연결
  .addNode("analyze", analyzeNode)
  .addNode("revise", reviseNode)
  .addNode("approve", approveNode)
  // 엣지 추가
  .addEdge(START, "analyze") // 시작 → 분석
  .addConditionalEdges("analyze", routeAfterAnalysis) // 분석 → 조건부 분기
  .addEdge("revise", "approve") // 수정 → 승인
  .addEdge("approve", END) // 승인 → 종료

// ============================================
// 5. COMPILE
// ============================================
// compile()은 그래프를 검증하고 실행 가능한 Runnable로 만든다.
// 이후 .invoke() 또는 .stream()으로 실행할 수 있다.
export const reviewGraph = workflow.compile()
