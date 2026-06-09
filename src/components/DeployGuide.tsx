/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Github, Zap, CheckCircle2, CloudLightning, ArrowRight, GitBranch, ShieldCheck } from "lucide-react";

export default function DeployGuide() {
  return (
    <div className="bg-zinc-900 border border-zinc-850 rounded-2xl p-6 shadow-xl flex flex-col gap-6">
      
      {/* Title */}
      <div className="flex items-center justify-between border-b border-zinc-800 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="p-2 rounded-xl bg-indigo-600/10 text-indigo-400 border border-indigo-505/20">
            <CloudLightning size={18} />
          </div>
          <div>
            <h3 className="font-sans font-bold text-sm text-zinc-100">GitHub 동기화 & Vercel 무료 클라우드 배포 센터</h3>
            <p className="text-[11px] text-zinc-500 font-sans mt-0.5">작성하신 시뮬레이터를 개인 깃허브 저장소에 저장하고 1분 만에 실서버에 배포하세요.</p>
          </div>
        </div>
        <span className="text-[10px] font-mono text-zinc-400 font-bold uppercase bg-zinc-950 px-2 py-0.5 rounded border border-zinc-800 flex items-center gap-1">
          <ShieldCheck size={11} className="text-emerald-400" />
          <span>vercel.json 준비완료</span>
        </span>
      </div>

      {/* Visual Deployment Flow Pipeline Diagram */}
      <div className="bg-zinc-955 rounded-xl border border-zinc-850 p-4 font-sans flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
        
        {/* Step 1 Node */}
        <div className="flex-1 flex flex-col items-center text-center p-3 rounded-lg border border-zinc-800 bg-zinc-900/60 w-full">
          <div className="w-8 h-8 rounded-full bg-emerald-900/40 text-emerald-400 border border-emerald-500/20 flex items-center justify-center font-bold mb-2">
            1
          </div>
          <span className="font-semibold text-zinc-200">AI Studio 작업</span>
          <span className="text-[10px] text-zinc-500 mt-0.5">기능 완성 및 로컬 빌드</span>
        </div>

        <ArrowRight className="text-zinc-700 hidden sm:block shrink-0" size={16} />

        {/* Step 2 Node */}
        <div className="flex-1 flex flex-col items-center text-center p-3 rounded-lg border border-indigo-900/40 bg-zinc-900/60 w-full">
          <div className="w-8 h-8 rounded-full bg-indigo-900/40 text-indigo-400 border border-indigo-505/20 flex items-center justify-center font-bold mb-2">
            2
          </div>
          <span className="font-semibold text-zinc-200">GitHub 내보내기</span>
          <span className="text-[10px] text-zinc-500 mt-0.5">코드 리포지토리 보관</span>
        </div>

        <ArrowRight className="text-zinc-700 hidden sm:block shrink-0" size={16} />

        {/* Step 3 Node */}
        <div className="flex-1 flex flex-col items-center text-center p-3 rounded-lg border border-zinc-805 bg-gradient-to-br from-zinc-900 to-black w-full">
          <div className="w-8 h-8 rounded-full bg-zinc-800 text-zinc-100 flex items-center justify-center font-bold mb-2">
            3
          </div>
          <span className="font-semibold text-zinc-200">Vercel 즉시 호스팅</span>
          <span className="text-[10px] text-zinc-500 mt-0.5">무료 영구 도메인 생성</span>
        </div>
      </div>

      {/* Two Columns instructions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 text-zinc-300 font-sans text-xs leading-relaxed">
        
        {/* GitHub Segment */}
        <div className="flex flex-col gap-3 p-4 bg-zinc-950/40 border border-zinc-850 rounded-xl">
          <div className="flex items-center gap-2 mb-1.5">
            <div className="p-1 px-1.5 bg-zinc-900 text-zinc-200 border border-zinc-800 rounded">
              <Github size={14} />
            </div>
            <h4 className="font-bold text-zinc-200 font-sans text-xs">Phase A. 저작 코드 GitHub 동기화 </h4>
          </div>
          
          <ol className="space-y-3.5 select-text">
            <li className="flex gap-2 items-start">
              <span className="text-emerald-400 font-mono font-bold shrink-0 mt-0.5">①</span>
              <span>오른쪽 상단 메뉴의 **'Export to GitHub'** 또는 설정을 누른 뒤 내보내기를 진행합니다.</span>
            </li>
            <li className="flex gap-2 items-start">
              <span className="text-emerald-400 font-mono font-bold shrink-0 mt-0.5">②</span>
              <span>깃허브 로그인 창이 뜨면 권한을 동의하고, 새 저장소 이름(예: `python-loop-simulator`)을 지어 내보냅니다.</span>
            </li>
            <li className="flex gap-2 items-start">
              <span className="text-emerald-400 font-mono font-bold shrink-0 mt-0.5">③</span>
              <span>동기화가 완료되면 리포지토리에 소스코드가 깔끔히 주입되며 모든 커밋 역사가 완벽히 이전됩니다.</span>
            </li>
          </ol>
          
          <div className="mt-2.5 p-3 rounded-lg bg-zinc-900/60 border border-zinc-800 text-[11px] text-zinc-500 font-mono flex items-center gap-1.5">
            <GitBranch size={13} className="text-zinc-600" />
            <span>Branch: main (production) synced</span>
          </div>
        </div>

        {/* Vercel Segment */}
        <div className="flex flex-col gap-3 p-4 bg-zinc-950/40 border border-zinc-850 rounded-xl">
          <div className="flex items-center gap-2 mb-1.5">
            <div className="p-1 px-1.5 bg-zinc-900 text-zinc-200 border border-zinc-800 rounded">
              <Zap size={14} />
            </div>
            <h4 className="font-bold text-zinc-200 font-sans text-xs">Phase B. Vercel 클라우드 영구 배포</h4>
          </div>

          <ol className="space-y-3.5 select-text">
            <li className="flex gap-2 items-start">
              <span className="text-indigo-400 font-mono font-bold shrink-0 mt-0.5">①</span>
              <span>[Vercel](https://vercel.com)에 로그인(GitHub 간편 로그인 권장)하여 메인 대시보드로 이동합니다.</span>
            </li>
            <li className="flex gap-2 items-start">
              <span className="text-indigo-400 font-mono font-bold shrink-0 mt-0.5">②</span>
              <span>**'Add New' ❯ 'Project'**를 클릭하고, 이전한 `python-loop-simulator` 깃허브 리포지토리를 임포트(Import)합니다.</span>
            </li>
            <li className="flex gap-2 items-start">
              <span className="text-indigo-400 font-mono font-bold shrink-0 mt-0.5">③</span>
              <span>Build & Development Settings는 기본값(Vite 자동 감지)으로 두고, **Deploy** 버튼을 누르면 끝입니다!</span>
            </li>
          </ol>

          <div className="mt-2.5 p-3 rounded-lg bg-indigo-950/15 border border-indigo-900/20 text-[11px] text-indigo-400 font-mono flex items-center gap-1.5 font-bold">
            <CheckCircle2 size={13} className="text-indigo-400" />
            <span>vercel.json에 의해 싱글페이지 라우팅 탑재됨!</span>
          </div>
        </div>

      </div>

      {/* Deployment Footer Hint */}
      <div className="bg-zinc-950 rounded-xl border border-zinc-850 p-4 font-sans text-[11px] text-zinc-500 select-text">
        <span className="font-semibold text-zinc-300">💡 왜 이 두 시스템의 연동이 강력한가요?</span>
        <p className="mt-1 leading-relaxed">
          이렇게 깃허브-버셀 파이프라인이 매핑되면, 개발자가 로컬 코드나 깃허브 상에서 코드 파일을 한 번만 갱신(git push)해도, 버셀 클라우드에 실시간으로 빌드 트리거가 연동되어 약 20초 안에 당신의 실제 도메인 사이트에 즉시 업데이트가 반영됩니다. 이 편리함을 직접 느껴 보세요!
        </p>
      </div>

    </div>
  );
}
