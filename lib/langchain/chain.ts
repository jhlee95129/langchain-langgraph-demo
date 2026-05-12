import { ChatAnthropic } from "@langchain/anthropic"
import { ChatPromptTemplate } from "@langchain/core/prompts"
import { StringOutputParser } from "@langchain/core/output_parsers"

// ============================================
// 1. ChatModel — LLM 래퍼
// ============================================
// ChatAnthropic은 Claude API를 호출하는 LangChain 모델 래퍼다.
// temperature가 낮을수록 일관된 결과, 높을수록 창의적인 결과.
const model = new ChatAnthropic({
  model: "claude-sonnet-4-20250514",
  temperature: 0.3,
})

// ============================================
// 2. Prompt Template — 재사용 가능한 프롬프트
// ============================================
// {text}와 {language}는 실행 시 값이 채워지는 변수다.
// system 메시지로 역할을 부여하고, human 메시지로 입력을 전달한다.
const prompt = ChatPromptTemplate.fromMessages([
  [
    "system",
    "You are a professional translator. Translate the following text to {language}. Only output the translation, nothing else.",
  ],
  ["human", "{text}"],
])

// ============================================
// 3. Output Parser — 출력 변환
// ============================================
// StringOutputParser는 ChatModel의 AIMessage를 순수 문자열로 변환한다.
const outputParser = new StringOutputParser()

// ============================================
// 4. LCEL Chain — 파이프로 연결
// ============================================
// prompt → model → outputParser 순서로 데이터가 흐른다.
// Python에서는 prompt | model | outputParser 로 쓰지만,
// JS에서는 .pipe()를 사용한다.
//
// 이 체인은 하나의 "Runnable" 이 되어
// .invoke() — 한 번에 결과 받기
// .stream() — 토큰 단위 스트리밍
// .batch()  — 여러 입력 동시 처리
// 를 모두 지원한다.
export const translationChain = prompt.pipe(model).pipe(outputParser)
