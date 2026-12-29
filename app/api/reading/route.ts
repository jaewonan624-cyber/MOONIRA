import OpenAI from "openai";
import { NextResponse } from "next/server";

const topics = ["연애", "재회", "금전", "직장", "인간관계", "종합운"];
const positionPool = ["현재의 흐름", "지나온 흐름", "지금의 상황", "앞으로의 방향", "내가 놓친 부분", "도움이 되는 선택", "마음에 남길 조언", "주변의 영향", "가까운 실천", "전체를 잇는 메시지"];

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
    const requestedCount = Number.parseInt(String(spread).match(/\d+/)?.[0] || "3", 10);
    if (!Number.isInteger(requestedCount) || requestedCount < 1 || requestedCount > 10 || !Array.isArray(cards) || cards.length !== requestedCount) return NextResponse.json({ error: "카드 구성을 다시 확인해 주세요." }, { status: 400 });
    const positions = positionPool.slice(0, requestedCount);
    const cardText = Array.isArray(cards) ? cards.slice(0, positions.length).map((c: any, i: number) => `${positions[i]}: ${String(c.name || "선택 카드")} (${String(c.orientation || "정방향")}; ${String(c.meaning || "")})`).join("\n") : "";
    const prompt = `당신은 따뜻하고 신중한 타로 리딩 안내자입니다. 타로는 오락과 자기성찰을 위한 콘텐츠이며 미래를 확정하거나 의료·법률·투자 판단을 대신하지 않습니다.
주제: ${topic}
질문: ${question.trim()}
선택된 카드:
${cardText}
한국어로 답하세요. 아래 형식을 지키세요.
1. 전체 흐름: 2~3문장
2. 카드별 해석: 각 카드의 정방향/역방향과 상징을 질문에 연결해 설명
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