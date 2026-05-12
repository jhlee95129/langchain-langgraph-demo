"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"

const LANGUAGES = ["Korean", "Japanese", "Spanish", "French", "German"]

export default function LangChainPage() {
  const [text, setText] = useState("")
  const [language, setLanguage] = useState("Korean")
  const [result, setResult] = useState("")
  const [isStreaming, setIsStreaming] = useState(false)

  async function handleTranslate() {
    if (!text.trim()) return

    setResult("")
    setIsStreaming(true)

    const response = await fetch("/api/langchain", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text, language }),
    })

    // ReadableStream reader로 토큰 단위 수신
    const reader = response.body!.getReader()
    const decoder = new TextDecoder()

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      setResult((prev) => prev + decoder.decode(value))
    }

    setIsStreaming(false)
  }

  return (
    <div className="mx-auto flex min-h-svh max-w-2xl flex-col gap-6 p-6">
      <div>
        <a href="/" className="text-sm text-muted-foreground hover:underline">
          &larr; Back
        </a>
        <h1 className="mt-2 text-xl font-semibold">
          LangChain: LCEL Translation Chain
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          PromptTemplate → ChatAnthropic → StringOutputParser 를 .pipe()로
          연결한 체인
        </p>
      </div>

      {/* 개념 다이어그램 */}
      <div className="rounded-lg border bg-muted/50 p-4 font-mono text-xs">
        <div className="text-muted-foreground">LCEL Chain Flow:</div>
        <div className="mt-2">
          {"{ text, language }"} → [PromptTemplate] → [ChatAnthropic] →
          [StringOutputParser] → string
        </div>
      </div>

      {/* 입력 영역 */}
      <div className="flex flex-col gap-3">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="번역할 텍스트를 입력하세요..."
          className="min-h-[100px] resize-none rounded-lg border bg-background p-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
        />

        <div className="flex items-center gap-3">
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="rounded-lg border bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            {LANGUAGES.map((lang) => (
              <option key={lang} value={lang}>
                {lang}
              </option>
            ))}
          </select>

          <Button onClick={handleTranslate} disabled={isStreaming || !text.trim()}>
            {isStreaming ? "번역 중..." : "번역"}
          </Button>
        </div>
      </div>

      {/* 결과 영역 */}
      {(result || isStreaming) && (
        <div className="rounded-lg border p-4">
          <div className="mb-2 text-xs font-medium text-muted-foreground">
            Result {isStreaming && "(streaming...)"}
          </div>
          <div className="whitespace-pre-wrap text-sm">
            {result}
            {isStreaming && (
              <span className="inline-block animate-pulse">▊</span>
            )}
          </div>
        </div>
      )}

      {/* 코드 설명 */}
      <div className="rounded-lg border p-4">
        <h2 className="mb-2 text-sm font-medium">핵심 코드</h2>
        <pre className="overflow-x-auto rounded bg-muted p-3 text-xs leading-relaxed">
          {`// 1. 모델 생성
const model = new ChatAnthropic({ model: "claude-sonnet-4-20250514" })

// 2. 프롬프트 템플릿 (변수: {text}, {language})
const prompt = ChatPromptTemplate.fromMessages([
  ["system", "Translate to {language}. Only output the translation."],
  ["human", "{text}"],
])

// 3. 출력 파서 (AIMessage → string)
const outputParser = new StringOutputParser()

// 4. LCEL 체인: pipe()로 연결
const chain = prompt.pipe(model).pipe(outputParser)

// 실행: .invoke() 또는 .stream()
const result = await chain.stream({ text, language })`}
        </pre>
      </div>
    </div>
  )
}
