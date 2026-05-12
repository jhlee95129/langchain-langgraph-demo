import { reviewGraph } from "@/lib/langgraph/graph"

export async function POST(req: Request) {
  const { text } = await req.json()

  // .invoke()는 그래프 전체를 실행하고 최종 state를 반환한다.
  // 체인의 .invoke()와 달리, 그래프는 여러 노드를 거치며
  // 조건부 분기도 처리한다.
  const result = await reviewGraph.invoke({
    originalText: text,
  })

  // 프론트엔드가 각 노드의 결과를 시각화할 수 있도록
  // 전체 state를 JSON으로 반환한다.
  return Response.json({
    analysis: result.analysis,
    score: result.score,
    revisedText: result.revisedText || null,
    finalOutput: result.finalOutput,
    executedNodes: result.executedNodes,
    path: result.executedNodes.includes("revise")
      ? "analyze → revise → approve"
      : "analyze → approve",
  })
}
