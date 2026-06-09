/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Sparkles,
  Code,
  GraduationCap,
  Play,
  Pause,
  SkipBack,
  SkipForward,
  ChevronLeft,
  ChevronRight,
  Lightbulb,
  CloudLightning,
  CornerDownRight,
  BookOpen,
  Info
} from "lucide-react";

import { runPythonSimulator, CODE_TEMPLATES } from "./simulator";
import { TraceStep, VMResult } from "./types";
import CodeEditor from "./components/CodeEditor";
import Visualizer from "./components/Visualizer";
import LoopBuilder from "./components/LoopBuilder";
import DeployGuide from "./components/DeployGuide";

export default function App() {
  const [activePresetId, setActivePresetId] = useState<string>("range-sum");
  const [code, setCode] = useState<string>("");
  const [vmResult, setVmResult] = useState<VMResult>({ success: true, steps: [] });
  const [activeStepIdx, setActiveStepIdx] = useState<number>(0);
  const [playSpeedMs, setPlaySpeedMs] = useState<number>(750);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  
  // Navigation tabs state
  const [activeTab, setActiveTab] = useState<"visualizer" | "builder" | "deploy">("visualizer");

  // Load preset on mount or change
  useEffect(() => {
    const preset = CODE_TEMPLATES.find(p => p.id === activePresetId);
    if (preset) {
      setCode(preset.code);
      const result = runPythonSimulator(preset.code);
      setVmResult(result);
      setActiveStepIdx(0);
      setIsPlaying(false);
    }
  }, [activePresetId]);

  // Handle re-compile / running custom user code
  const handleReloadAndRun = () => {
    const result = runPythonSimulator(code);
    setVmResult(result);
    setActiveStepIdx(0);
    setIsPlaying(false);
    
    // Switch to visualizer if on other tabs so they can see results
    if (activeTab !== "deploy") {
      setActiveTab("visualizer");
    }
  };

  // Automated step playback loop
  useEffect(() => {
    let intervalId: any = null;

    if (isPlaying && vmResult.success && vmResult.steps.length > 0) {
      intervalId = setInterval(() => {
        setActiveStepIdx(prev => {
          if (prev < vmResult.steps.length - 1) {
            return prev + 1;
          } else {
            setIsPlaying(false);
            return prev;
          }
        });
      }, playSpeedMs);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [isPlaying, vmResult, playSpeedMs]);

  // Manual trace step adjusters
  const handleNextStep = () => {
    setIsPlaying(false);
    if (vmResult.steps.length > 0 && activeStepIdx < vmResult.steps.length - 1) {
      setActiveStepIdx(prev => prev + 1);
    }
  };

  const handlePrevStep = () => {
    setIsPlaying(false);
    if (activeStepIdx > 0) {
      setActiveStepIdx(prev => prev - 1);
    }
  };

  const handleJumpToStart = () => {
    setIsPlaying(false);
    setActiveStepIdx(0);
  };

  const handleJumpToEnd = () => {
    setIsPlaying(false);
    if (vmResult.steps.length > 0) {
      setActiveStepIdx(vmResult.steps.length - 1);
    }
  };

  // Handle assembly builder return insertions
  const handleApplyAssembledCode = (newCode: string) => {
    setCode(newCode);
    const result = runPythonSimulator(newCode);
    setVmResult(result);
    setActiveStepIdx(0);
    setIsPlaying(false);
    setActiveTab("visualizer");
  };

  const currentPreset = CODE_TEMPLATES.find(p => p.id === activePresetId);
  const currentStep: TraceStep | undefined = vmResult.steps[activeStepIdx];
  const totalSteps = vmResult.steps.length;

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col font-sans selection:bg-indigo-500/30 selection:text-indigo-200">
      
      {/* 1. APP TOP GREETING HEADER */}
      <header className="bg-zinc-90 w-full border-b border-zinc-900 px-6 py-4 flex flex-col md:flex-row items-center justify-between gap-4 sticky top-0 z-40 backdrop-blur pb-3.5 bg-zinc-950/90">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-emerald-600 via-indigo-600 to-indigo-700 flex items-center justify-center text-white shadow-lg shadow-indigo-500/10">
            <GraduationCap size={22} className="stroke-[2.2]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold tracking-tight text-white">Python Loop Simulator</h1>
              <span className="text-[10px] bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 font-mono px-1.5 py-0.5 rounded font-bold uppercase tracking-wider">
                V3.5 Engine
              </span>
            </div>
            <p className="text-[11px] text-zinc-400 font-medium">파이썬 반복문 실행 구조를 한 라인씩 분해해서 전사하는 메모리 가상 디버거</p>
          </div>
        </div>

        {/* Global tab options */}
        <div className="flex items-center gap-2 text-xs font-semibold">
          <button
            onClick={() => setActiveTab("visualizer")}
            className={`px-3.5 py-2 rounded-lg cursor-pointer border transition-all ${
              activeTab === "visualizer"
                ? "bg-zinc-900 border-zinc-800 text-zinc-100 shadow-sm"
                : "border-transparent text-zinc-400 hover:text-zinc-200"
            }`}
          >
            시뮬레이션 모니터
          </button>
          <button
            onClick={() => setActiveTab("builder")}
            className={`px-3.5 py-2 rounded-lg cursor-pointer border transition-all ${
              activeTab === "builder"
                ? "bg-zinc-900 border-zinc-800 text-zinc-100 shadow-sm"
                : "border-transparent text-zinc-400 hover:text-zinc-200"
            }`}
          >
            코드 조립기
          </button>
          <button
            onClick={() => setActiveTab("deploy")}
            className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg border cursor-pointer transition-all ${
              activeTab === "deploy"
                ? "bg-indigo-950/30 border-indigo-900 text-indigo-400 font-bold"
                : "border-transparent text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/30"
            }`}
          >
            <CloudLightning size={13} className="animate-bounce" />
            <span>GitHub ₩ Vercel 배포</span>
          </button>
        </div>
      </header>

      {/* 2. MAIN HUB WORKSPACE */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-6 py-6 flex flex-col gap-6">
        
        {/* Preset selections section */}
        <div className="flex flex-col gap-2 bg-gradient-to-br from-zinc-900 to-zinc-950 border border-zinc-850 p-4.5 rounded-2xl relative overflow-hidden">
          <div className="absolute right-[-10px] top-[-10px] opacity-5 pointer-events-none">
            <Sparkles size={160} className="text-indigo-500" />
          </div>
          
          <div className="flex items-center gap-1.5 mb-2.5 text-zinc-400">
            <BookOpen size={14} className="text-zinc-500" />
            <span className="font-sans text-xs font-semibold">
              교육 코스웨어: 파이썬 반복문 기초부터 고급까지 예제 로드
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2 w-full text-xs font-sans">
            {CODE_TEMPLATES.map((tpl) => {
              const isActive = tpl.id === activePresetId;
              let diffBadgeColor = "";
              if (tpl.difficulty === "초급") diffBadgeColor = "text-emerald-400 bg-emerald-950/40 border-emerald-800/20";
              else if (tpl.difficulty === "중급") diffBadgeColor = "text-amber-400 bg-amber-950/40 border-amber-800/20";
              else diffBadgeColor = "text-rose-400 bg-rose-950/40 border-rose-800/20";

              return (
                <button
                  key={tpl.id}
                  onClick={() => {
                    setActivePresetId(tpl.id);
                  }}
                  className={`flex flex-col items-start gap-1 p-3.5 rounded-xl border text-left cursor-pointer transition-all ${
                    isActive
                      ? "bg-zinc-900 border-indigo-505/50 shadow-md ring-1 ring-indigo-505/20 text-zinc-100"
                      : "bg-zinc-950/40 border-zinc-805/80 text-zinc-400 hover:bg-zinc-900/40 hover:border-zinc-800 hover:text-zinc-200"
                  }`}
                >
                  <div className="flex items-center justify-between w-full">
                    <span className={`text-[9px] px-1.5 py-0.5 rounded border ${diffBadgeColor} font-bold`}>
                      {tpl.difficulty}
                    </span>
                    <span className="text-[10px] font-mono text-zinc-650 font-bold uppercase">{tpl.category}</span>
                  </div>
                  <span className="font-sans font-bold text-xs leading-5 mt-1 line-clamp-2">
                    {tpl.name}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Dynamic Preset Explanatory Hints */}
        {currentPreset && (
          <div className="flex flex-col gap-2 p-4 bg-zinc-950 border border-zinc-900 rounded-xl font-sans text-xs text-zinc-400 leading-relaxed max-w-full">
            <div className="flex items-center gap-1.5 text-zinc-300 font-semibold mb-1">
              <Info size={13} className="text-indigo-400" />
              <span>{currentPreset.name} 요점 가이드</span>
            </div>
            <p className="pl-4.5">{currentPreset.description}</p>
          </div>
        )}

        {/* Split grid for primary interactive areas */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* LEFT COLUMN (Editor & Builder) - 5 Cols */}
          <div className="lg:col-span-5 flex flex-col gap-5">
            <div className="w-full">
              <CodeEditor
                code={code}
                onChange={setCode}
                currentLineIdx={vmResult.success && currentStep ? currentStep.lineIndex : -1}
                errorLineIdx={!vmResult.success && vmResult.error ? vmResult.error.lineIndex : undefined}
                errorMessage={!vmResult.success && vmResult.error ? vmResult.error.message : undefined}
                onRun={handleReloadAndRun}
              />
            </div>

            {/* If Builder tab is selected, show loop builder here inline or highlight helper */}
            <div className="w-full">
              <LoopBuilder onApplyCode={handleApplyAssembledCode} />
            </div>
          </div>

          {/* RIGHT COLUMN (Monitor visualizer / Deploy Center) - 7 Cols */}
          <div className="lg:col-span-7 flex flex-col gap-5">
            
            {/* Visual Simulator Controller Console (Fixed deck) */}
            {vmResult.success && vmResult.steps.length > 0 && (
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4.5 flex flex-col gap-4 shadow-xl">
                
                {/* Visual Slider player bar header */}
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 border-b border-zinc-800 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse block" />
                    <span className="font-sans text-xs font-bold text-zinc-200">
                      STEP {activeStepIdx + 1} / {totalSteps}
                    </span>
                    <span className="font-mono text-[10px] text-zinc-500 bg-zinc-950 px-1.5 py-0.5 rounded border border-zinc-800 font-semibold uppercase">
                      line {currentStep ? currentStep.lineIndex + 1 : "?"} active
                    </span>
                  </div>

                  {/* Playback speed input controller */}
                  <div className="flex items-center gap-2 text-xs font-sans text-zinc-400 font-semibold">
                    <span>재생 속도:</span>
                    <input
                      type="range"
                      min="200"
                      max="1800"
                      step="100"
                      value={playSpeedMs}
                      onChange={e => setPlaySpeedMs(parseInt(e.target.value))}
                      className="w-24 accent-indigo-555 bg-zinc-800 h-1 roundedappearance-none cursor-pointer"
                    />
                    <span className="font-mono text-[10px] text-zinc-500 bg-zinc-950 px-1 py-0.5 rounded border border-zinc-800 font-bold min-w-[50px] text-center">
                      {(playSpeedMs / 1000).toFixed(1)}초
                    </span>
                  </div>
                </div>

                {/* Player button dock with slider index */}
                <div className="flex flex-col sm:flex-row items-center gap-4 text-xs">
                  
                  {/* Slider index meter */}
                  <div className="flex-1 w-full flex items-center gap-3">
                    <span className="font-mono text-[10px] text-zinc-500">S0</span>
                    <input
                      type="range"
                      min="0"
                      max={totalSteps - 1}
                      value={activeStepIdx}
                      onChange={e => {
                        setIsPlaying(false);
                        setActiveStepIdx(parseInt(e.target.value));
                      }}
                      className="flex-1 accent-indigo-500 bg-zinc-800 h-1.5 rounded-lg appearance-none cursor-pointer"
                    />
                    <span className="font-mono text-[10px] text-zinc-300 bg-zinc-950 border border-zinc-800 p-1 rounded font-bold">
                      S{activeStepIdx} / S{totalSteps - 1}
                    </span>
                  </div>

                  {/* Button controllers */}
                  <div className="flex items-center gap-1">
                    <button
                      onClick={handleJumpToStart}
                      disabled={activeStepIdx === 0}
                      className="p-2 border border-zinc-800 rounded-lg hover:bg-zinc-800 text-zinc-300 disabled:opacity-35 disabled:hover:bg-transparent cursor-pointer transition-colors"
                      title="처음으로"
                    >
                      <SkipBack size={13} className="fill-current" />
                    </button>
                    <button
                      onClick={handlePrevStep}
                      disabled={activeStepIdx === 0}
                      className="p-2 border border-zinc-800 rounded-lg hover:bg-zinc-800 text-zinc-300 disabled:opacity-35 disabled:hover:bg-transparent cursor-pointer transition-colors flex items-center gap-1 font-sans text-xs pr-2.5 font-bold"
                      title="이전 단계"
                    >
                      <ChevronLeft size={13} className="stroke-[2.5]" />
                      <span>이전</span>
                    </button>
                    
                    {/* Play / Stop toggle */}
                    <button
                      onClick={() => setIsPlaying(!isPlaying)}
                      className={`p-2 py-1.5 px-3.5 rounded-lg ${
                        isPlaying 
                          ? "bg-rose-600 hover:bg-rose-500 text-white" 
                          : "bg-indigo-600 hover:bg-indigo-500 text-white"
                      } cursor-pointer transition-colors flex items-center gap-1.5 font-sans font-bold text-xs select-none shadow`}
                    >
                      {isPlaying ? (
                        <>
                          <Pause size={12} className="fill-current" />
                          <span>정지</span>
                        </>
                      ) : (
                        <>
                          <Play size={12} className="fill-current" />
                          <span>자동재생</span>
                        </>
                      )}
                    </button>

                    <button
                      onClick={handleNextStep}
                      disabled={activeStepIdx === totalSteps - 1}
                      className="p-2 border border-zinc-800 rounded-lg hover:bg-zinc-800 text-zinc-300 disabled:opacity-35 disabled:hover:bg-transparent cursor-pointer transition-colors flex items-center gap-1 font-sans text-xs pl-2.5 font-bold"
                      title="다음 단계"
                    >
                      <span>다음</span>
                      <ChevronRight size={13} className="stroke-[2.5]" />
                    </button>
                    <button
                      onClick={handleJumpToEnd}
                      disabled={activeStepIdx === totalSteps - 1}
                      className="p-2 border border-zinc-800 rounded-lg hover:bg-zinc-800 text-zinc-300 disabled:opacity-35 disabled:hover:bg-transparent cursor-pointer transition-colors"
                      title="끝으로"
                    >
                      <SkipForward size={13} className="fill-current" />
                    </button>
                  </div>

                </div>

              </div>
            )}

            {/* Interactive Screen Display Panel based on activeTab */}
            <div className="flex-1">
              <AnimatePresence mode="wait">
                {activeTab === "visualizer" && (
                  <motion.div
                    key="visualizer"
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.2 }}
                  >
                    <Visualizer
                      currentStep={currentStep}
                      allSteps={vmResult.steps}
                      activeStepIdx={activeStepIdx}
                    />
                  </motion.div>
                )}

                {activeTab === "builder" && (
                  <motion.div
                    key="builder"
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.2 }}
                    className="p-6 bg-zinc-900 border border-zinc-800 rounded-2xl flex flex-col gap-4 font-sans text-xs text-zinc-400"
                  >
                    <div className="flex items-center gap-2 text-zinc-200 font-bold text-sm border-b border-zinc-800 pb-2">
                      <Code size={16} className="text-emerald-400" />
                      <span>코드 빌더에 관하여</span>
                    </div>
                    <p className="leading-relaxed">
                      좌측의 코드 조립기에서 마우스 클릭과 슬라이더 컨트롤을 변경하면 
                      파이썬 반복문이 즉시 안전하게 오토 컴파일 포팅 설계됩니다. 
                      조립 결과물을 적용하면, 시뮬레이터가 이 사이클을 받아들여 가상 실행 결과를 갱신합니다.
                    </p>
                    <p className="leading-relaxed text-zinc-500">
                      * 팁: 생성 원리를 공부한 다음, 에디터 영역으로 넘어가서 수치나 조건 분기(`if/else`)문을 직접 개입하여 커스터마이징해 보면 교육 학습 효과가 극대화됩니다.
                    </p>
                  </motion.div>
                )}

                {activeTab === "deploy" && (
                  <motion.div
                    key="deploy"
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    transition={{ duration: 0.2 }}
                  >
                    <DeployGuide />
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* 3. Educational Helper hints */}
            {currentPreset && currentPreset.hints && currentPreset.hints.length > 0 && activeTab === "visualizer" && (
              <div className="bg-zinc-90 w-full bg-zinc-900/40 border border-zinc-850 rounded-2xl p-5 flex flex-col gap-3 font-sans text-xs">
                <div className="flex items-center gap-2 text-zinc-200 font-bold border-b border-zinc-800 pb-2.5">
                  <Lightbulb className="text-amber-400 animate-pulse" size={15} />
                  <span>학습 분석 가이드 및 체크리스트</span>
                </div>
                <div className="grid grid-cols-1 gap-3.5 pl-1 select-text">
                  {currentPreset.hints.map((hint, index) => (
                    <div key={index} className="flex gap-2.5 items-start">
                      <span className="flex items-center justify-center w-5 h-5 bg-zinc-900 text-zinc-500 font-mono text-[10px] font-bold rounded border border-zinc-800 shrink-0 select-none">
                        {index + 1}
                      </span>
                      <p className="text-zinc-400 leading-relaxed pt-0.5">{hint}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
            
          </div>

        </div>

      </main>

      {/* FOOTER */}
      <footer className="bg-zinc-950 border-t border-zinc-900/80 px-6 py-5 flex items-center justify-between text-xs text-zinc-650 font-sans mt-10">
        <span>© 25-26 Python Loop Simulator Studio. Open Educational Engine.</span>
        <span>Hosted via Vercel CDN • Code Synced • Antigravity Verified</span>
      </footer>

    </div>
  );
}

