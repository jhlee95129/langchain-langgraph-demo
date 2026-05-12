import { translationChain } from "@/lib/langchain/chain"

export async function POST(req: Request) {
  const { text, language } = await req.json()

  // .stream()은 체인을 실행하고 AsyncIterable<string>을 반환한다.
  // 각 청크는 모델이 생성한 토큰 조각이다.
  const stream = await translationChain.stream({ text, language })

  // LangChain의 AsyncIterable을 웹 표준 ReadableStream으로 변환
  const encoder = new TextEncoder()
  const readableStream = new ReadableStream({
    async start(controller) {
      for await (const chunk of stream) {
        controller.enqueue(encoder.encode(chunk))
      }
      controller.close()
    },
  })

  return new Response(readableStream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Transfer-Encoding": "chunked",
    },
  })
}
