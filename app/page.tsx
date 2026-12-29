 "use client";

import { useEffect, useMemo, useState } from "react";
import { Sparkles, Moon, Heart, Coins, BriefcaseBusiness, Users, Stars, ArrowRight, RotateCcw, LockKeyhole, Menu, X } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { tarotDeck, type TarotCard } from "@/lib/tarot-deck";

const topics = [
  { name:"연애", icon:Heart, desc:"새로운 인연과 관계의 흐름" },
  { name:"재회", icon:RotateCcw, desc:"다시 이어질 관계와 나의 마음" },
  { name:"금전", icon:Coins, desc:"소비 습관과 재정의 방향" },
  { name:"직장", icon:BriefcaseBusiness, desc:"일과 커리어의 고민" },
  { name:"인간관계", icon:Users, desc:"사람 사이의 거리와 균형" },
  { name:"종합운", icon:Stars, desc:"요즘 내 삶을 둘러싼 전체 흐름" },
];
export default function Home() {
  const [topic,setTopic] = useState("연애");
  const [customerName,setCustomerName] = useState("");
  const [sharedView,setSharedView] = useState(false);
  const [question,setQuestion] = useState("");
  const [spread,setSpread] = useState("AI 자동 리딩");
  const [sessionType,setSessionType] = useState<"first"|"additional">("first");
  const [paymentMethod,setPaymentMethod] = useState<"kakaopay"|"bank">("kakaopay");
  const [drawn,setDrawn] = useState<(TarotCard & { reversedDraw:boolean })[]>([]);
  const [reading,setReading] = useState("");
  const [loading,setLoading] = useState(false);
  const [stage,setStage] = useState<"home"|"draw"|"result">("home");
  const [modal,setModal] = useState<"login"|"signup"|null>(null);
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [authMessage,setAuthMessage] = useState("");
  const [userEmail,setUserEmail] = useState("");
  const [mobileMenu,setMobileMenu] = useState(false);
  const count = spread === "AI 자동 리딩" ? (question.trim().length > 180 ? 7 : question.trim().length > 70 ? 5 : 3) : Number.parseInt(spread,10) || 3;
  const price = sessionType === "first" ? 15000 : 20000;

  const selected = useMemo(() => drawn.slice(0,count),[drawn,count]);

  useEffect(() => {
    const encoded = new URLSearchParams(window.location.search).get("shared");
    if (!encoded) return;
    try {
      const normalized = encoded.replace(/-/g, "+").replace(/_/g, "/");
      const binary = atob(normalized);
      const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
      const payload = JSON.parse(new TextDecoder().decode(bytes));
      if (payload?.reading && Array.isArray(payload.cards)) {
        setCustomerName(String(payload.name || "상담자"));
        setTopic(String(payload.topic || "종합운"));
        setQuestion(String(payload.question || ""));
        setReading(String(payload.reading));
        setDrawn(payload.cards);
        setSpread(`${payload.cards.length}장 리딩`);
        setSharedView(true);
        setStage("result");
      }
    } catch { /* 잘못되거나 손상된 공유 링크는 일반 첫 화면으로 표시 */ }
  }, []);

  function shareReading() {
    const payload = { name: customerName.trim() || "상담자", topic, question, reading, cards: selected.map(({name,symbol,meaning,reversed,reversedDraw}) => ({name,symbol,meaning,reversed,reversedDraw})) };
    const bytes = new TextEncoder().encode(JSON.stringify(payload));
    let binary = "";
    bytes.forEach(byte => binary += String.fromCharCode(byte));
    const encoded = btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
    const url = `${window.location.origin}${window.location.pathname}?shared=${encoded}`;
    navigator.clipboard?.writeText(url).then(() => alert("상담 결과 링크를 복사했어요. 링크를 상담자에게 보내주세요."));
  }

  function begin() {
    if (question.trim().length < 3) { alert("고민이나 궁금한 점을 세 글자 이상 적어주세요."); return; }
    setReading(""); setDrawn([]); setStage("draw");
  }
  function shuffleCards() {
    // Fisher–Yates: 78장 전체를 편향 없이 섞고 중복 없이 선택합니다.
    const shuffled = [...tarotDeck];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    setDrawn(shuffled.slice(0, count).map(card => ({ ...card, reversedDraw: Math.random() < 0.5 })));
  }
  async function makeReading() {
    if (selected.length !== count) return;
    setLoading(true);
    try {
      const res = await fetch("/api/reading",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name:customerName,topic,question,spread:`${count}장 리딩`,cards:selected.map(c=>({...c,meaning:c.reversedDraw?c.reversed:c.meaning,orientation:c.reversedDraw?"역방향":"정방향"}))})});
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "리딩에 실패했어요.");
      setReading(data.reading); setStage("result");
    } catch(e:any) { alert(e.message || "잠시 후 다시 시도해 주세요."); }
    finally { setLoading(false); }
  }
  async function auth() {
    const supabase = getSupabase();
    if (!supabase) { setAuthMessage("회원가입 기능을 사용하려면 Supabase 설정이 필요해요. 설치 안내 파일을 확인해 주세요."); return; }
    const result = modal === "signup"
      ? await supabase.auth.signUp({email,password})
      : await supabase.auth.signInWithPassword({email,password});
    if (result.error) setAuthMessage(result.error.message);
    else { setUserEmail(email); setAuthMessage(modal === "signup" ? "가입 확인 메일을 보냈어요. 이메일을 확인해 주세요." : "로그인했어요."); if (modal === "login") setModal(null); }
  }

  return <main className="moonora-night min-h-screen overflow-hidden">
    <div className="pointer-events-none fixed inset-0 -z-10">
      <div className="absolute -left-32 top-20 h-80 w-80 rounded-full bg-[#eee7ff] blur-3xl opacity-70"/>
      <div className="absolute -right-24 top-72 h-96 w-96 rounded-full bg-[#f8eaf4] blur-3xl opacity-60"/>
      <div className="absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-[#e9efff] blur-3xl opacity-60"/>
    </div>
    <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-6 md:px-8">
      <button onClick={()=>{setStage("home");window.scrollTo({top:0,behavior:"smooth"});}} className="flex items-center gap-2 text-left">
        <span className="grid h-10 w-10 place-items-center rounded-2xl bg-[#eee9ff] text-[#7965b6]"><Moon size={21}/></span>
        <span><span className="block text-lg font-semibold tracking-[.16em]">MOONORA</span><span className="block text-[10px] tracking-[.22em] text-[#8b849d]">A MOMENT FOR YOURSELF</span></span>
      </button>
      <nav className="hidden items-center gap-8 text-sm text-[#777087] md:flex">
        <a href="#how" className="hover:text-[#7965b6]">이용 방법</a><a href="#about" className="hover:text-[#7965b6]">타로룸 소개</a>
      </nav>
      <div className="hidden items-center gap-3 md:flex">
        {userEmail ? <span className="text-sm text-[#777087]">{userEmail}</span> : <button onClick={()=>{setModal("login");setAuthMessage("");}} className="rounded-full px-4 py-2 text-sm text-[#6e6484] hover:bg-white">로그인</button>}
      </div>
      <button className="md:hidden" onClick={()=>setMobileMenu(!mobileMenu)} aria-label="메뉴">{mobileMenu?<X/>:<Menu/>}</button>
    </header>
    {mobileMenu && <div className="mx-5 rounded-2xl bg-white p-4 shadow-soft md:hidden"><button onClick={()=>setModal("login")} className="mr-4 text-sm">로그인</button><button onClick={()=>setModal("signup")} className="text-sm">회원가입</button></div>}

    {stage==="home" && <>
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-10 md:grid-cols-[1.05fr_.95fr] md:px-8 md:pb-28 md:pt-16">
        <div>
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#e9e3f5] bg-white/70 px-4 py-2 text-xs tracking-wide text-[#8170b6]"><Sparkles size={14}/> 오늘의 마음을 읽는 시간</div>
          <h1 className="text-4xl font-semibold leading-[1.25] tracking-tight md:text-6xl">마음이 복잡한 날,<br/><span className="text-[#8d79c8]">카드에게 물어보세요.</span></h1>
          <p className="mt-6 max-w-lg text-base leading-8 text-[#777087] md:text-lg">정답을 맞히기보다 내 마음을 들여다보는 시간.<br className="hidden md:block"/> AI 타로와 함께 지금의 고민을 차분히 정리해 보세요.</p>
          <button onClick={()=>document.getElementById("start")?.scrollIntoView({behavior:"smooth"})} className="mt-9 inline-flex items-center gap-3 rounded-full bg-[#8170b6] px-7 py-4 text-sm font-semibold text-white shadow-[0_12px_30px_rgba(129,112,182,.25)] transition hover:-translate-y-0.5 hover:bg-[#6e5da4]">나의 타로 리딩 시작하기 <ArrowRight size={17}/></button>
          <p className="mt-4 text-xs text-[#a19aad]">첫 상담 15,000원 · 추가 상담 20,000원</p>
        </div>
        <div className="relative mx-auto flex w-full max-w-md items-center justify-center py-8">
          <div className="absolute h-72 w-72 rounded-full border border-[#e7def8] md:h-96 md:w-96"/>
          <div className="absolute h-60 w-60 rounded-full border border-dashed border-[#d9cfee] md:h-80 md:w-80"/>
          <div className="relative flex h-64 w-48 -rotate-[10deg] flex-col items-center justify-center rounded-[28px] border border-white bg-gradient-to-br from-[#d9d0f2] via-[#b9a9df] to-[#9180c2] text-white shadow-[0_28px_60px_rgba(83,65,132,.25)]">
            <div className="absolute inset-3 rounded-[20px] border border-white/50"/><span className="text-6xl">☾</span><span className="mt-5 text-xs tracking-[.35em]">THE MOON</span><span className="mt-2 text-[10px] tracking-[.2em] opacity-80">XVIII · INTUITION</span><span className="absolute bottom-7 text-xl">✧　✦　✧</span>
          </div>
          <div className="absolute right-4 top-8 rotate-[12deg] rounded-2xl border border-white bg-white/80 p-4 text-3xl text-[#9b89cb] shadow-soft">✧</div>
          <div className="absolute bottom-8 left-1 rounded-2xl border border-white bg-white/80 p-4 text-2xl text-[#b68ba9] shadow-soft">♡</div>
        </div>
      </section>
      <section id="start" className="mx-auto max-w-5xl scroll-mt-8 px-5 pb-24 md:px-8">
        <div className="mb-9 text-center"><p className="text-xs font-semibold tracking-[.25em] text-[#9888c4]">YOUR QUESTION, YOUR CARDS</p><h2 className="mt-3 text-3xl font-semibold">어떤 이야기가 궁금한가요?</h2><p className="mt-3 text-sm text-[#8b849d]">마음이 향하는 주제를 골라주세요.</p></div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {topics.map(({name,icon:Icon,desc})=><button key={name} onClick={()=>setTopic(name)} className={`rounded-3xl border p-5 text-left transition ${topic===name?"border-[#b9a9df] bg-white shadow-soft":"border-white bg-white/55 hover:border-[#e0d8f0] hover:bg-white"}`}><div className="flex items-center justify-between"><span className={`grid h-11 w-11 place-items-center rounded-2xl ${topic===name?"bg-[#eee9ff] text-[#806db7]":"bg-[#f5f1fa] text-[#9b91ac]"}`}><Icon size={20}/></span><span className={`h-2.5 w-2.5 rounded-full ${topic===name?"bg-[#8d79c8]":"bg-[#e5dfed]"}`}/></div><h3 className="mt-4 font-semibold">{name}</h3><p className="mt-1 text-xs text-[#938ca0]">{desc}</p></button>)}
        </div>
        <div className="mt-6 rounded-[28px] border border-white bg-white/80 p-6 shadow-soft md:p-8">
          <label className="block text-sm font-semibold text-[#655b79]">상담자 이름</label>
          <input value={customerName} onChange={e=>setCustomerName(e.target.value)} maxLength={30} placeholder="이름 또는 닉네임을 입력해 주세요" className="mt-3 w-full rounded-2xl border border-[#eeeaf4] bg-[#fcfbfe] px-4 py-3 text-sm outline-none placeholder:text-[#b4afbd] focus:border-[#b8a8dc]" />
          <p className="mt-2 text-[11px] text-[#aaa4b3]">상담 결과에 표시할 이름이나 닉네임을 입력해 주세요.</p>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3"><div><h3 className="font-semibold">나의 질문</h3><p className="mt-1 text-xs text-[#9a93a6]">구체적으로 적을수록 생각을 정리하는 데 도움이 돼요.</p></div><span className="rounded-full bg-[#f3effa] px-3 py-1 text-xs text-[#8b7bb5]">{topic} 리딩</span></div>
          <textarea value={question} onChange={e=>setQuestion(e.target.value)} maxLength={500} placeholder="예) 요즘 새로운 만남을 시작해도 괜찮을까요? 지금 내가 생각해 봐야 할 점은 무엇일까요?" className="mt-5 min-h-32 w-full resize-y rounded-2xl border border-[#eeeaf4] bg-[#fcfbfe] p-4 text-sm leading-7 outline-none placeholder:text-[#b4afbd] focus:border-[#b8a8dc]"/>
          <div className="mt-2 flex items-center justify-between"><span className="text-[11px] text-[#aaa4b3]">개인정보나 실명 등 민감한 정보는 적지 않는 것을 권장해요.</span><span className="text-xs text-[#aaa4b3]">{question.length}/500</span></div>
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4"><div className="flex items-center gap-2 text-xs text-[#8f879d]">카드 수 <button onClick={()=>setSpread("3장 리딩")} className={`rounded-full px-4 py-2 ${spread==="3장 리딩"?"bg-[#eee9ff] text-[#7865b2]":"bg-[#f6f3f9]"}`}>3장</button><button onClick={()=>setSpread("5장 리딩")} className={`rounded-full px-4 py-2 ${spread==="5장 리딩"?"bg-[#eee9ff] text-[#7865b2]":"bg-[#f6f3f9]"}`}>5장</button><button onClick={()=>setSpread("7장 리딩")} className={`rounded-full px-4 py-2 ${spread==="7장 리딩"?"bg-[#eee9ff] text-[#7865b2]":"bg-[#f6f3f9]"}`}>7장</button><button onClick={()=>setSpread("AI 자동 리딩")} className={`rounded-full px-4 py-2 ${spread==="AI 자동 리딩"?"bg-[#eee9ff] text-[#7865b2]":"bg-[#f6f3f9]"}`}>AI 자동</button><button onClick={()=>setSpread("1장 리딩") } className={`rounded-full px-4 py-2 ${spread==="1장 리딩"?"bg-[#eee9ff] text-[#7865b2]":"bg-[#f6f3f9]"}`}>1장</button></div><button onClick={begin} className="inline-flex items-center gap-2 rounded-full bg-[#8170b6] px-6 py-3 text-sm font-semibold text-white hover:bg-[#6e5da4]">카드 뽑기 <ArrowRight size={16}/></button></div>
        </div>
          <div className="mt-7 rounded-2xl bg-[#f8f5fc] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="font-semibold text-[#655b79]">상담 이용권</p><p className="mt-1 text-xs text-[#958da3]">첫 상담 15,000원 · 추가 상담 20,000원</p></div><strong className="text-xl text-[#806db7]">{price.toLocaleString("ko-KR")}원</strong></div>
            <div className="mt-4 flex flex-wrap gap-2"><button onClick={()=>setSessionType("first")} className={`rounded-full px-4 py-2 text-xs ${sessionType==="first"?"bg-[#8170b6] text-white":"bg-white text-[#8170b6]"}`}>첫 상담</button><button onClick={()=>setSessionType("additional")} className={`rounded-full px-4 py-2 text-xs ${sessionType==="additional"?"bg-[#8170b6] text-white":"bg-white text-[#8170b6]"}`}>추가 상담</button></div>
            <div className="mt-4 flex flex-wrap gap-2"><button onClick={()=>setPaymentMethod("kakaopay")} className={`rounded-xl border px-4 py-3 text-sm ${paymentMethod==="kakaopay"?"border-[#8170b6] bg-white":"border-transparent bg-white/60"}`}>카카오페이</button><button onClick={()=>setPaymentMethod("bank")} className={`rounded-xl border px-4 py-3 text-sm ${paymentMethod==="bank"?"border-[#8170b6] bg-white":"border-transparent bg-white/60"}`}>계좌이체</button></div>
            <p className="mt-3 text-xs leading-5 text-[#9b93a8]">현재 결제는 테스트 화면입니다. 카카오페이 가맹점 승인과 계좌 정보 등록 전에는 실제 결제가 진행되지 않습니다.</p>
            <a href={process.env.NEXT_PUBLIC_KAKAO_CHANNEL_URL || "#"} target="_blank" rel="noreferrer" className="mt-4 inline-flex rounded-full border border-[#e8e0f2] bg-white px-4 py-2 text-xs font-medium text-[#8170b6]">MOONORA 카카오톡 상담 문의 ↗</a>
          </div>
      </section>
      <section id="how" className="border-y border-[#eee9f4] bg-white/55 py-20"><div className="mx-auto max-w-5xl px-5 md:px-8"><div className="text-center"><p className="text-xs tracking-[.25em] text-[#9888c4]">HOW IT WORKS</p><h2 className="mt-3 text-3xl font-semibold">세 단계면 충분해요</h2></div><div className="mt-12 grid gap-8 md:grid-cols-3">{[{n:"01",t:"고민을 적어요",d:"지금 마음에 걸리는 질문을 편하게 적어주세요.",i:"✎"},{n:"02",t:"카드를 선택해요",d:"직접 카드를 뽑고 상징을 살펴봅니다.",i:"✧"},{n:"03",t:"나만의 리딩을 받아요",d:"AI가 카드의 상징과 질문을 연결해 해석해요.",i:"☾"}].map(x=><div key={x.n} className="text-center"><div className="mx-auto grid h-16 w-16 place-items-center rounded-3xl bg-[#f0ebfa] text-3xl text-[#8b79be]">{x.i}</div><p className="mt-5 text-xs tracking-widest text-[#a79abf]">{x.n}</p><h3 className="mt-2 font-semibold">{x.t}</h3><p className="mt-2 text-sm leading-6 text-[#8d8699]">{x.d}</p></div>)}</div></div></section>
      <section id="about" className="mx-auto max-w-4xl px-5 py-20 text-center"><Sparkles className="mx-auto text-[#a18ecf]"/><h2 className="mt-4 text-2xl font-semibold">타로는 답을 정해주는 도구가 아니라,<br/>나를 돌아보는 작은 계기예요.</h2><p className="mx-auto mt-5 max-w-2xl text-sm leading-7 text-[#898295]">MOONORA은 타로 카드의 상징을 바탕으로 생각을 정리하도록 돕는 자기성찰 콘텐츠입니다. 중요한 의료·법률·금융 결정은 전문가의 도움과 객관적인 정보를 함께 확인해 주세요.</p></section>
    </>}

    {stage==="draw" && <section className="mx-auto max-w-4xl px-5 pb-28 pt-10 md:px-8"><button onClick={()=>setStage("home")} className="text-sm text-[#91899f]">← 질문 수정하기</button><div className="mt-8 text-center"><p className="text-xs tracking-[.25em] text-[#9888c4]">PICK YOUR CARDS</p><h1 className="mt-3 text-3xl font-semibold">78장의 카드 중 무작위로 카드를 뽑아요</h1><p className="mt-3 text-sm text-[#8b849d]">질문을 떠올리며 아래 버튼을 눌러 78장 전체 덱에서 중복 없이 무작위로 선택합니다.</p><div className="mt-3 inline-flex rounded-full bg-white px-4 py-2 text-xs text-[#8170b6]">{topic} · {spread}</div></div>
      <div className="mt-12 flex min-h-64 flex-wrap justify-center gap-4">{drawn.length===0?Array.from({length:count}).map((_,i)=><div key={i} className="grid h-60 w-40 place-items-center rounded-2xl border border-dashed border-[#cfc4e4] bg-white/50 text-4xl text-[#b2a4d1]">✧</div>):drawn.map((c,i)=><div key={c.name} className="flex h-60 w-40 flex-col items-center justify-center rounded-2xl border border-white bg-gradient-to-br from-[#d9d0f2] to-[#9280c2] text-white shadow-soft"><span className="text-5xl">{c.symbol}</span><span className="mt-7 text-sm tracking-widest">{c.name}</span><span className="mt-2 text-[10px] opacity-80">{c.reversedDraw?"역방향":"정방향"}</span><span className="mt-1 text-[10px] opacity-80">{i+1} / {count}</span></div>)}</div>
      <div className="mt-9 text-center">{drawn.length===0?<button onClick={shuffleCards} className="rounded-full bg-[#8170b6] px-8 py-4 text-sm font-semibold text-white">카드 펼치기 ✧</button>:<><p className="text-sm text-[#8170b6]">카드가 선택되었어요. 이제 AI 리딩을 받아볼까요?</p><button disabled={loading} onClick={makeReading} className="mt-5 rounded-full bg-[#8170b6] px-8 py-4 text-sm font-semibold text-white disabled:opacity-50">{loading?"리딩을 준비하고 있어요...":"내 카드 해석하기 →"}</button><button onClick={shuffleCards} className="ml-3 rounded-full bg-white px-6 py-4 text-sm text-[#8170b6]">다시 뽑기</button></>}</div>
    </section>}

    {stage==="result" && <section className="mx-auto max-w-3xl px-5 pb-28 pt-10 md:px-8"><div className="text-center"><p className="text-xs tracking-[.25em] text-[#9888c4]">YOUR TAROT MESSAGE</p><h1 className="mt-3 text-3xl font-semibold">{customerName ? `${customerName}님의 오늘의 리딩` : "오늘의 리딩"}</h1><p className="mt-2 text-xs text-[#9b93a8]">78장 덱 · {selected.length}장 선택</p><p className="mt-3 text-sm text-[#8b849d]">카드의 메시지를 천천히 읽어보세요.</p></div><div className="mt-9 flex justify-center gap-3">{selected.map(c=><div key={c.name} className="flex h-40 w-28 flex-col items-center justify-center rounded-2xl bg-gradient-to-br from-[#d9d0f2] to-[#9280c2] text-white shadow-soft"><span className="text-4xl">{c.symbol}</span><span className="mt-4 text-xs">{c.name}</span><span className="mt-1 text-[9px]">{c.reversedDraw?"역방향":"정방향"}</span></div>)}</div><div className="mt-8 rounded-[28px] border border-white bg-white p-6 shadow-soft md:p-9"><div className="mb-5 flex items-center gap-2 text-sm font-semibold text-[#8875bd]"><Sparkles size={16}/> {topic} 리딩</div><div className="whitespace-pre-wrap text-sm leading-8 text-[#5f596c]">{reading}</div><p className="mt-6 border-t border-[#f0ecf5] pt-4 text-[11px] leading-5 text-[#aaa4b3]">이 결과는 타로 상징을 바탕으로 한 오락·자기성찰 콘텐츠입니다. 공유 링크를 받은 사람은 링크를 통해 이 상담 내용을 볼 수 있습니다.</p></div><div className="mt-7 flex flex-wrap justify-center gap-3">{!sharedView && <button onClick={shareReading} className="rounded-full border border-[#e5deef] bg-white px-7 py-3 text-sm text-[#8170b6]">상담자에게 링크 보내기 ↗</button>}<button onClick={()=>{setStage("home");setQuestion("");setReading("");setSharedView(false);}} className="rounded-full bg-[#8170b6] px-7 py-3 text-sm font-semibold text-white">새로운 질문하기</button><button onClick={()=>{navigator.clipboard?.writeText(reading);alert("리딩 내용을 복사했어요.");}} className="rounded-full border border-[#e5deef] bg-white px-7 py-3 text-sm text-[#8170b6]">결과 복사하기</button></div></section>}

    <footer className="border-t border-[#eee9f4] bg-white/50 px-5 py-9 text-center text-xs leading-6 text-[#a29baa]"><p className="font-semibold tracking-[.2em] text-[#8b7bb5]">MOONORA</p><p className="mt-2">타로는 오락 및 자기성찰을 위한 콘텐츠이며 미래를 보장하지 않습니다.</p><p>중요한 의사결정은 신뢰할 수 있는 정보와 전문가의 조언을 함께 확인하세요.</p><p className="mt-3">© 2026 MOONORA. All rights reserved.</p></footer>

    {modal && <div className="fixed inset-0 z-50 grid place-items-center bg-[#29243b]/30 p-5 backdrop-blur-sm"><div className="w-full max-w-md rounded-[28px] bg-white p-7 shadow-soft"><div className="flex items-center justify-between"><div><p className="text-xs tracking-[.2em] text-[#9a88c8]">WELCOME TO MOONORA</p><h2 className="mt-2 text-2xl font-semibold">{modal==="signup"?"처음 오셨나요?":"다시 만나 반가워요."}</h2></div><button onClick={()=>setModal(null)}><X className="text-[#8d8699]"/></button></div><p className="mt-3 text-sm text-[#8d8699]">이메일로 간편하게 시작할 수 있어요.</p><label className="mt-6 block text-xs text-[#777087]">이메일</label><input value={email} onChange={e=>setEmail(e.target.value)} type="email" placeholder="hello@example.com" className="mt-2 w-full rounded-xl border border-[#eeeaf4] bg-[#fcfbfe] px-4 py-3 text-sm outline-none focus:border-[#b8a8dc]"/><label className="mt-4 block text-xs text-[#777087]">비밀번호</label><input value={password} onChange={e=>setPassword(e.target.value)} type="password" placeholder="6자 이상 입력" className="mt-2 w-full rounded-xl border border-[#eeeaf4] bg-[#fcfbfe] px-4 py-3 text-sm outline-none focus:border-[#b8a8dc]"/><button onClick={auth} className="mt-6 w-full rounded-full bg-[#8170b6] py-3.5 text-sm font-semibold text-white">{modal==="signup"?"회원가입":"로그인"}</button>{authMessage&&<p className="mt-4 text-xs leading-5 text-[#8b79be]">{authMessage}</p>}<p className="mt-5 text-center text-xs text-[#9a93a6]">{modal==="signup"?"이미 계정이 있나요?":"아직 계정이 없나요?"} <button onClick={()=>{setModal(modal==="signup"?"login":"signup");setAuthMessage("");}} className="font-semibold text-[#8170b6]">{modal==="signup"?"로그인":"회원가입"}</button></p><p className="mt-4 flex items-center justify-center gap-1 text-[10px] text-[#aaa4b3]"><LockKeyhole size={11}/> 비밀번호는 인증 서비스에서 안전하게 관리돼요.</p></div></div>}
  </main>;
}