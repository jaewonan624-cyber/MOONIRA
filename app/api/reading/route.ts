import OpenAI from "openai";
import { NextResponse } from "next/server";

const topics = ["연애", "재회", "금전", "직장", "인간관계", "종합운"];
const spreadNames: Record<string, string[]> = {
  "1장 리딩": ["현재의 흐름"],
  "3장 리딩": ["지나온 흐름", "지금의 상황", "앞으로의 방향"],
};

export async function POST(req: Request) {
  try {
    const { topic, question, spread, cards } = await req.json();
    if (!topics.includes(topic) || typeof question !== "string" || question.trim().length < 3) {
      return NextResponse.json({ error: "주제와 질문을 3자 이상 입력해 주세요." }, { status: 400 });
    }
    if (question.length > 500) return NextResponse.json({ error: "질문은 500자 이내로 작성해 주세요." }, { status: 400 });

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) return NextResponse.json({ error: "아직 AI 상담 연결이 완료되지 않았어요. 관리자 설정에서 OPENAI_API_KEY를 등록해 주세요." }, { status: 503 });

    const client = new OpenAI({ apiKey });
    const positions = spreadNames[spread] || spreadNames["3장 리딩"];
    const cardText = Array.isArray(cards) ? cards.slice(0, positions.length).map((c: any, i: number) => `${positions[i]}: ${String(c.name || "선택 카드")} (${String(c.meaning || "")})`).join("\n") : "";
    const prompt = `당신은 따뜻하고 신중한 타로 리딩 안내자입니다. 타로는 오락과 자기성찰을 위한 콘텐츠이며 미래를 확정하거나 의료·법률·투자 판단을 대신하지 않습니다.
주제: ${topic}
질문: ${question.trim()}
선택된 카드:
${cardText}
한국어로 답하세요. 아래 형식을 지키세요.
1. 전체 흐름: 2~3문장
2. 카드별 해석: 카드가 가진 상징을 질문에 연결해 설명
3. 지금 해볼 수 있는 행동: 현실적이고 부담 없는 제안 3개
4. 마음에 남길 한마디: 짧은 문장
단정적인 예언, 공포 조장, 금전적 수익 보장, 상대방의 속마음을 사실처럼 단정하는 표현은 피하세요.`;
    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
      input: prompt,
    });
    return NextResponse.json({ reading: response.output_text });
  } catch (error) {
    console.error("reading error", error);
    return NextResponse.json({ error: "리딩을 만드는 중 문제가 생겼어요. 잠시 후 다시 시도해 주세요." }, { status: 500 });
  }
}