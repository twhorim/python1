/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { TraceStep, VMResult, LoopContext, CodeTemplate } from "./types";

interface BlockInfo {
  headerIndex: number;
  type: "for" | "while" | "if" | "elif" | "else";
  indent: number;
  bodyStart: number;
  bodyEnd: number;
  exitLine: number;
}

// Simple and safe python expression evaluator inside local JS context
export function evaluatePyExpr(expr: string, context: { [key: string]: any }): any {
  let jsExpr = expr.trim();

  // Replace Python operators and constants with equivalent JS
  // Handle True, False
  jsExpr = jsExpr.replace(/\bTrue\b/g, "true");
  jsExpr = jsExpr.replace(/\bFalse\b/g, "false");

  // Handle Python standard helper functions
  jsExpr = jsExpr.replace(/len\s*\(([^)]+)\)/g, "($1).length");
  jsExpr = jsExpr.replace(/min\s*\(([^)]+)\)/g, "Math.min($1)");
  jsExpr = jsExpr.replace(/max\s*\(([^)]+)\)/g, "Math.max($1)");

  // Handle logical operators carefully with bounds
  jsExpr = jsExpr.replace(/\band\b/g, "&&");
  jsExpr = jsExpr.replace(/\bor\b/g, "||");
  jsExpr = jsExpr.replace(/\bnot\b/g, "!");

  // Handle Python integer division: a // b => Math.floor(a / b)
  // Simple check for '//' operator
  if (jsExpr.includes("//")) {
    const parts = jsExpr.split("//");
    if (parts.length === 2) {
      return Math.floor(evaluatePyExpr(parts[0], context) / evaluatePyExpr(parts[1], context));
    }
  }

  // Create isolated evaluator function
  try {
    const keys = Object.keys(context);
    const values = Object.values(context);
    const evaluator = new Function(...keys, `return (${jsExpr});`);
    return evaluator(...values);
  } catch (err: any) {
    throw new Error(`식 평가 오류: "${expr}" - ${err.message}`);
  }
}

// Parses range() or list literal references
export function evaluatePyIterable(expr: string, context: { [key: string]: any }): any[] {
  const trimmed = expr.trim();

  // 1. Check if it's a range(...)
  const rangeMatch = trimmed.match(/^range\s*\(([^)]+)\)$/);
  if (rangeMatch) {
    const argsStr = rangeMatch[1];
    // Split args but respect nesting
    const args = argsStr.split(",").map(arg => evaluatePyExpr(arg, context));
    
    let start = 0;
    let stop = 0;
    let step = 1;

    if (args.length === 1) {
      stop = args[0];
    } else if (args.length === 2) {
      start = args[0];
      stop = args[1];
    } else if (args.length === 3) {
      start = args[0];
      stop = args[1];
      step = args[2];
    }

    if (step === 0) throw new Error("range()의 step은 0일 수 없습니다.");

    const result: number[] = [];
    if (step > 0) {
      for (let i = start; i < stop; i += step) {
        result.push(i);
      }
    } else {
      for (let i = start; i > stop; i += step) {
        result.push(i);
      }
    }
    return result;
  }

  // 2. Check if it's a list literal: [1, 2, 3] or [x, y]
  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    const content = trimmed.slice(1, -1).trim();
    if (!content) return [];
    
    // Split by comma (naive split, is sufficient for basic array literals)
    const items = content.split(",").map(item => evaluatePyExpr(item, context));
    return items;
  }

  // 3. Otherwise treat as a variable containing an iterable (like numbers)
  try {
    const evaluated = evaluatePyExpr(trimmed, context);
    if (Array.isArray(evaluated)) {
      return [...evaluated];
    }
    if (typeof evaluated === "string") {
      return evaluated.split("");
    }
    throw new Error(`${trimmed}는 순회 가능한(Iterable) 자료형이 아닙니다.`);
  } catch (err: any) {
    throw new Error(`이터러블 평가 실패: ${err.message}`);
  }
}

// Translates a Python print instruction to readable string state
function resolvePrintStatement(printCode: string, context: { [key: string]: any }): string {
  // Extract argument between print(...)
  const innerMatch = printCode.match(/^print\s*\((.*)\)$/);
  if (!innerMatch) return "";
  
  const argsStr = innerMatch[1].trim();
  if (!argsStr) return "";

  // Support python f-string: print(f"val: {i}") / print(f'val: {i}')
  if (argsStr.startsWith("f\"") || argsStr.startsWith("f'")) {
    const quote = argsStr.slice(1, 2); // get " or '
    let template = argsStr.slice(2, -1); // strip f" and "
    
    // Find all expressions inside { ... }
    const matches = template.match(/\{([^}]+)\}/g);
    if (matches) {
      for (const m of matches) {
        const pyExpr = m.slice(1, -1);
        try {
          const val = evaluatePyExpr(pyExpr, context);
          template = template.replace(m, String(val));
        } catch (e) {
          template = template.replace(m, `<Error: ${pyExpr}>`);
        }
      }
    }
    return template;
  }

  // Support normal variable/expression print
  try {
    const val = evaluatePyExpr(argsStr, context);
    return String(val);
  } catch (e) {
    // If multiple expressions separated by commas, e.g., print("Sum:", total)
    try {
      // Very simple parser for print parameters
      const parts = argsStr.split(",").map(p => p.trim());
      const values = parts.map(p => {
        if ((p.startsWith('"') && p.endsWith('"')) || (p.startsWith("'") && p.endsWith("'"))) {
          return p.slice(1, -1);
        }
        return evaluatePyExpr(p, context);
      });
      return values.join(" ");
    } catch {
      return argsStr; // Fallback to raw string if evaluation fails
    }
  }
}

export function runPythonSimulator(pythonCode: string): VMResult {
  const steps: TraceStep[] = [];
  const lines = pythonCode.split("\n");
  
  // 1. Analyze indentation and clean comments
  const lineDetails = lines.map((lineStr, idx) => {
    // Calculate indentation level (using spaces/tabs)
    const rawIndent = lineStr.match(/^[\s\t]*/)?.[0] || "";
    // Count trailing spaces, where tab equals 4 spaces
    const indentCount = Array.from(rawIndent).reduce((sum, ch) => sum + (ch === "\t" ? 4 : 1), 0);

    // Strip comments
    let codeStr = lineStr.trim();
    if (codeStr.includes("#")) {
      const parts = codeStr.split("#");
      // Basic check to see if the hash is inside a string
      const firstPartHashCount = parts[0].split(/'|"/).length;
      if (firstPartHashCount % 2 === 1) { // Hash is outside quote boundary
        codeStr = parts[0].trim();
      }
    }

    return {
      index: idx,
      originalText: lineStr,
      trimmedCode: codeStr,
      indent: indentCount,
      isBlank: codeStr.length === 0,
    };
  });

  // 2. Pre-parse Block Structures (Indentation analysis)
  const blocks: BlockInfo[] = [];
  const blockMap: { [lineIdx: number]: BlockInfo } = {};

  for (let i = 0; i < lineDetails.length; i++) {
    const line = lineDetails[i];
    if (line.isBlank) continue;

    // Detect construct headers
    let type: BlockInfo["type"] | null = null;
    if (line.trimmedCode.startsWith("for ") && line.trimmedCode.endsWith(":")) {
      type = "for";
    } else if (line.trimmedCode.startsWith("while ") && line.trimmedCode.endsWith(":")) {
      type = "while";
    } else if (line.trimmedCode.startsWith("if ") && line.trimmedCode.endsWith(":")) {
      type = "if";
    } else if (line.trimmedCode.startsWith("elif ") && line.trimmedCode.endsWith(":")) {
      type = "elif";
    } else if (line.trimmedCode.startsWith("else ") && line.trimmedCode.endsWith(":")) {
      type = "else";
    }

    if (type) {
      // Find the end boundary of this block (where indent goes back to <= current indent)
      let bodyEnd = i;
      let exitLine = lineDetails.length;
      
      for (let j = i + 1; j < lineDetails.length; j++) {
        if (lineDetails[j].isBlank) continue;
        if (lineDetails[j].indent <= line.indent) {
          bodyEnd = j - 1;
          exitLine = j;
          break;
        }
        bodyEnd = j; // Keep extending
      }

      const block: BlockInfo = {
        headerIndex: i,
        type,
        indent: line.indent,
        bodyStart: i + 1,
        bodyEnd,
        exitLine,
      };
      blocks.push(block);
      blockMap[i] = block;
    }
  }

  // 3. Virtual Machine execution loop
  let pc = 0;
  let stdout = "";
  const variables: { [name: string]: any } = {};
  const variableHistory: { [name: string]: any[] } = {};
  
  // Track runtime loop ranges and active loops
  // Map of loopLineIndex -> { loopVar, values[], currentIndex }
  const loopStates: {
    [lineIdx: number]: {
      loopVar?: string;
      values: any[];
      currentIndex: number;
      type: "for" | "while";
      rangeParams?: { start: number; stop: number; step: number };
      collectionName?: string;
    };
  } = {};

  // Track IF block branch selections inside an IF-ELIF-ELSE chain.
  // Map of indentLevel -> boolean (whether a branch in current scope was executed)
  const ifChainSelected: { [indent: number]: boolean } = {};

  let stepCount = 0;
  const maxSteps = 450; // Safety threshold

  try {
    while (pc < lineDetails.length && stepCount < maxSteps) {
      const line = lineDetails[pc];

      if (line.isBlank) {
        pc++;
        continue;
      }

      // Check if we are stepping out of an IF chain scope
      // (Whenever indentation changes back to a shallower depth, clear that chain's selected flag)
      for (const indentKey of Object.keys(ifChainSelected).map(Number)) {
        if (line.indent <= indentKey) {
          delete ifChainSelected[indentKey];
        }
      }

      stepCount++;
      const currentCode = line.trimmedCode;
      let explanation = "";
      let targetVariable: string | undefined = undefined;
      let isConditionEvaluation = false;
      let conditionResult: boolean | undefined = undefined;
      let nextPc = pc + 1;
      let currentOutputLine: string | undefined = undefined;
      let hasBreak = false;
      let hasContinue = false;

      // Find currently active loop context for explanation assistance
      let activeLoopIndex: number | undefined = undefined;
      // Loop backwards from pc to find active loop frame
      for (let l = blocks.length - 1; l >= 0; l--) {
        const b = blocks[l];
        if ((b.type === "for" || b.type === "while") && pc >= b.bodyStart && pc <= b.bodyEnd) {
          activeLoopIndex = b.headerIndex;
          break;
        }
      }
      const activeLoopState = activeLoopIndex !== undefined ? loopStates[activeLoopIndex] : undefined;
      let activeLoopContext: LoopContext | undefined = undefined;
      if (activeLoopState && activeLoopIndex !== undefined) {
        const block = blockMap[activeLoopIndex];
        activeLoopContext = {
          loopType: activeLoopState.type,
          loopVar: activeLoopState.loopVar,
          collectionName: activeLoopState.collectionName,
          collectionValues: activeLoopState.values,
          currentIndex: activeLoopState.currentIndex,
          currentValue: activeLoopState.values[activeLoopState.currentIndex],
          rangeParams: activeLoopState.rangeParams,
        };
      }

      // EXECUTE STATEMENTS BY CATEGORY
      
      // A. LOOP HEADERS (for / while)
      if (blockMap[pc] && (blockMap[pc].type === "for" || blockMap[pc].type === "while")) {
        const block = blockMap[pc];
        isConditionEvaluation = true;

        if (block.type === "for") {
          // Syntax: for var in iterable:
          const forMatch = currentCode.match(/^for\s+([a-zA-Z_][a-zA-Z0-9_]*)\s+in\s+(.+):$/);
          if (!forMatch) {
            throw new Error(`for 루프 구문 오류: "${currentCode}". 형식이 맞지 않습니다.`);
          }
          const loopVar = forMatch[1];
          const iterableExpr = forMatch[2].trim();

          // Initialize loop state if not created yet
          if (!loopStates[pc]) {
            const iterableValues = evaluatePyIterable(iterableExpr, variables);
            
            // Analyze range params to provide rich range context
            let rangeParams: LoopContext["rangeParams"] | undefined = undefined;
            if (iterableExpr.startsWith("range")) {
              const rangeArgs = iterableExpr.match(/range\s*\(([^)]+)\)/)?.[1].split(",").map(a => a.trim());
              if (rangeArgs) {
                const evaluatedArgs = rangeArgs.map(arg => evaluatePyExpr(arg, variables));
                if (evaluatedArgs.length === 1) {
                  rangeParams = { start: 0, stop: evaluatedArgs[0], step: 1 };
                } else if (evaluatedArgs.length === 2) {
                  rangeParams = { start: evaluatedArgs[0], stop: evaluatedArgs[1], step: 1 };
                } else if (evaluatedArgs.length === 3) {
                  rangeParams = { start: evaluatedArgs[0], stop: evaluatedArgs[1], step: evaluatedArgs[2] };
                }
              }
            }

            loopStates[pc] = {
              type: "for",
              loopVar,
              values: iterableValues,
              currentIndex: 0,
              rangeParams,
              collectionName: iterableExpr,
            };
          }

          const state = loopStates[pc];
          if (state.currentIndex < state.values.length) {
            const currentVal = state.values[state.currentIndex];
            variables[loopVar] = currentVal;
            targetVariable = loopVar;
            conditionResult = true;
            nextPc = pc + 1; // Enter loop body

            explanation = `for 반복문 시작: 변수 '${loopVar}'에 ${state.currentIndex + 1}번째 순회 값인 '${currentVal}'을(를) 대입하고 반복문 내부로 진입합니다.`;
          } else {
            // Out of elements
            conditionResult = false;
            nextPc = block.exitLine; // Skip loop body
            explanation = `for 반복문 종료: 모든 원소 순회가 끝났으므로 반복문을 탈출합니다.`;
            // Cleanup state
            delete loopStates[pc];
          }
        } 
        else if (block.type === "while") {
          // Syntax: while condition:
          const whileMatch = currentCode.match(/^while\s+(.+):$/);
          if (!whileMatch) {
            throw new Error(`while 루프 구문 오류: "${currentCode}". 형식이 맞지 않습니다.`);
          }
          const conditionExpr = whileMatch[1].trim();
          
          if (!loopStates[pc]) {
            loopStates[pc] = {
              type: "while",
              values: [],
              currentIndex: 0,
              collectionName: "while_loop",
            };
          }

          const evaluatedCond = evaluatePyExpr(conditionExpr, variables);
          conditionResult = !!evaluatedCond;

          if (conditionResult) {
            nextPc = pc + 1; // Enter loop body
            explanation = `while 조건 검사: '${conditionExpr}' 조건이 참(True)이므로, 반복 동작을 수행하기 위해 내부로 진입합니다.`;
          } else {
            nextPc = block.exitLine;
            explanation = `while 조건 검사: '${conditionExpr}' 조건이 거짓(False)이므로, 반복 수행을 멈추고 루프를 빠져나갑니다.`;
            delete loopStates[pc];
          }
        }

        // Attach updated loop state to trace
        if (loopStates[pc]) {
          const lState = loopStates[pc];
          activeLoopContext = {
            loopType: lState.type,
            loopVar: lState.loopVar,
            collectionName: lState.collectionName,
            collectionValues: lState.values,
            currentIndex: lState.currentIndex,
            currentValue: lState.values[lState.currentIndex],
            rangeParams: lState.rangeParams,
          };
        }
      }

      // B. CONDITIONAL HEADERS (if / elif / else)
      else if (blockMap[pc] && ["if", "elif", "else"].includes(blockMap[pc].type)) {
        const block = blockMap[pc];
        isConditionEvaluation = true;

        if (block.type === "if") {
          const ifMatch = currentCode.match(/^if\s+(.+):$/);
          if (!ifMatch) throw new Error(`if 조건문 오류: "${currentCode}"`);
          const conditionExpr = ifMatch[1].trim();
          const condVal = evaluatePyExpr(conditionExpr, variables);
          
          conditionResult = !!condVal;
          ifChainSelected[block.indent] = conditionResult; // Store for sibling elif/else

          if (conditionResult) {
            nextPc = pc + 1;
            explanation = `if 조건 검사: '${conditionExpr}' 조건이 참(True)이므로 if 블록 안으로 들어갑니다.`;
          } else {
            nextPc = block.exitLine;
            explanation = `if 조건 검사: '${conditionExpr}' 조건이 거짓(False)이므로 if 블록을 건너뜁니다.`;
          }
        } 
        else if (block.type === "elif") {
          const elifMatch = currentCode.match(/^elif\s+(.+):$/);
          if (!elifMatch) throw new Error(`elif 조건문 오류: "${currentCode}"`);
          const conditionExpr = elifMatch[1].trim();

          // Check if parent IF block was already satisfied
          const siblingSelected = ifChainSelected[block.indent] || false;

          if (siblingSelected) {
            conditionResult = false;
            nextPc = block.exitLine;
            explanation = `elif 조건 스킵: 이전 조건문(if/elif)이 이미 참(True)으로 실행되었으므로, 해당 조건을 평가하지 않고 실행 흐름을 건너뜁니다.`;
          } else {
            const condVal = evaluatePyExpr(conditionExpr, variables);
            conditionResult = !!condVal;
            if (conditionResult) {
              ifChainSelected[block.indent] = true;
              nextPc = pc + 1;
              explanation = `elif 조건 검사: '${conditionExpr}' 조건이 참(True)이므로 elif 블록 안으로 들아갑니다.`;
            } else {
              nextPc = block.exitLine;
              explanation = `elif 조건 검사: '${conditionExpr}' 조건이 거짓(False)이므로 elif 블록을 건너뜁니다.`;
            }
          }
        } 
        else if (block.type === "else") {
          const siblingSelected = ifChainSelected[block.indent] || false;

          if (siblingSelected) {
            conditionResult = false;
            nextPc = block.exitLine;
            explanation = `else 블록 스킵: 이전 조건문들(if/elif)에서 참(True)인 구간이 실행되었으므로 else 블록을 건너뜁니다.`;
          } else {
            conditionResult = true;
            ifChainSelected[block.indent] = true;
            nextPc = pc + 1;
            explanation = `else 블록 진입: 이전의 모든 조건(if/elif)이 거짓(False)이었기 때문에 예외 영역(else)을 실행합니다.`;
          }
        }
      }

      // C. LOOP CONTROL (break / continue)
      else if (currentCode === "break") {
        hasBreak = true;
        // Find closest active loop block to break out of
        let breakingLoopHeader: number | undefined = undefined;
        for (let l = blocks.length - 1; l >= 0; l--) {
          const b = blocks[l];
          if ((b.type === "for" || b.type === "while") && pc >= b.bodyStart && pc <= b.bodyEnd) {
            breakingLoopHeader = b.headerIndex;
            break;
          }
        }

        if (breakingLoopHeader !== undefined) {
          const block = blockMap[breakingLoopHeader];
          explanation = `break 제어문 실행: 가장 가까운 반복문(라인 ${breakingLoopHeader + 1})을 탈출하기 위해 루프 블록 끝으로 점프합니다.`;
          nextPc = block.exitLine;
          // Clear active loop state
          delete loopStates[breakingLoopHeader];
        } else {
          throw new Error("break 문이 반복문 영역 외부에서 무단 사용되었습니다.");
        }
      }

      else if (currentCode === "continue") {
        hasContinue = true;
        let continuingLoopHeader: number | undefined = undefined;
        for (let l = blocks.length - 1; l >= 0; l--) {
          const b = blocks[l];
          if ((b.type === "for" || b.type === "while") && pc >= b.bodyStart && pc <= b.bodyEnd) {
            continuingLoopHeader = b.headerIndex;
            break;
          }
        }

        if (continuingLoopHeader !== undefined) {
          const block = blockMap[continuingLoopHeader];
          explanation = `continue 제어문 실행: 이번 회차의 남은 구문 실행을 즉시 중단하고, 반복문 헤더(라인 ${continuingLoopHeader + 1}) 조건 검사로 바로 올라갑니다.`;
          
          const state = loopStates[continuingLoopHeader];
          if (state && state.type === "for") {
            // Increment index here since we loop back directly to header eval
            state.currentIndex++;
          }
          nextPc = continuingLoopHeader;
        } else {
          throw new Error("continue 문이 반복문 영역 외부에서 무단 사용되었습니다.");
        }
      }

      // D. PRINT STATEMENTS
      else if (currentCode.startsWith("print(") && currentCode.endsWith(")")) {
        const printed = resolvePrintStatement(currentCode, variables);
        currentOutputLine = printed;
        stdout += (stdout ? "\n" : "") + printed;
        explanation = `print() 함수 호출: 화면에 "${printed}"을(를) 출력하고 표준 콘솔 출력을 갱신합니다.`;
      }

      // E. GENERAL VARIABLE ASSIGNMENTS
      else if (currentCode.includes("=")) {
        // Handle assignment or augmented assignment: score = score + 10 / score += 10
        let varName = "";
        let opExpr = "";
        let isAugmented = false;
        let opSymbol = "";

        // Check +=, -=, *=, /=, //=, %=
        const augMatch = currentCode.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*(\+=|-=|\*=|\/\/=|\/=|%=)\s*(.+)$/);
        
        if (augMatch) {
          varName = augMatch[1];
          opSymbol = augMatch[2].slice(0, -1); // get +, -, * etc.
          opExpr = augMatch[3].trim();
          isAugmented = true;
        } else {
          const match = currentCode.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*(.+)$/);
          if (match) {
            varName = match[1];
            opExpr = match[2].trim();
          }
        }

        if (varName) {
          targetVariable = varName;
          const prevVal = variables[varName];

          if (isAugmented) {
            // Evaluated operand value
            let pyStatement = "";
            if (opSymbol === "//") {
              const rightVal = evaluatePyExpr(opExpr, variables);
              const leftVal = variables[varName];
              variables[varName] = Math.floor(leftVal / rightVal);
              pyStatement = `${varName} // ${opExpr}`;
            } else {
              pyStatement = `${varName} ${opSymbol} (${opExpr})`;
              variables[varName] = evaluatePyExpr(pyStatement, variables);
            }
            const newVal = variables[varName];
            explanation = `변수 대입 연산: 복합 대입기호('${opSymbol}=')를 수행하여, '${varName}'의 이전 값 [${prevVal ?? "None"}]에 '${opExpr}'의 결과인 [${evaluatePyExpr(opExpr, variables)}]을(를) '${opSymbol}' 해 주어, 최종 값 [${newVal}]이 되었습니다.`;
          } else {
            const val = evaluatePyExpr(opExpr, variables);
            variables[varName] = val;
            const newVal = val;
            explanation = `변수 대입 연산: '${opExpr}' 식의 결과값인 [${JSON.stringify(newVal)}]을(를) 변수 '${varName}'에 대입합니다.`;
          }
        } else {
          explanation = `구문 실행: "${currentCode}" 라인을 실행합니다.`;
        }
      }

      // F. OTHER STATEMENTS (pass, simple expression)
      else {
        if (currentCode === "pass") {
          explanation = "pass 지시문: 아무것도 수행하지 않고 그냥 넘어갑니다.";
        } else {
          explanation = `코드 실행: "${currentCode}" 명령을 실행합니다.`;
        }
      }

      // 4. CHECK LOOP BOUNDRIES & AUTO LOOP BACK
      // If next line index corresponds to exiting the body of a loop, we must route program counter back to loop header!
      // This is necessary because python is linear: if user finishes executing the last block statement, it must head back to the loop checker.
      let activeLoopToRedirect: number | undefined = undefined;
      for (const loopHeaderIdx of Object.keys(loopStates).map(Number)) {
        const block = blockMap[loopHeaderIdx];
        if (block && nextPc === block.exitLine) {
          // This tells us the program completed executing the body of this loop in standard sequence, and wants to escape or go back
          activeLoopToRedirect = loopHeaderIdx;
        }
      }

      if (activeLoopToRedirect !== undefined) {
        const state = loopStates[activeLoopToRedirect];
        if (state.type === "for") {
          // Normal sequential execution increment for target iterable
          state.currentIndex++;
        }
        nextPc = activeLoopToRedirect; // Redirect PC back to loop condition header
      }

      // Record variable values history for plotting trend graph
      const currentVarsSnapshot = { ...variables };
      for (const name of Object.keys(currentVarsSnapshot)) {
        if (!variableHistory[name]) {
          variableHistory[name] = Array(steps.length).fill(null);
        }
        variableHistory[name].push(currentVarsSnapshot[name]);
      }
      // Fill in history for existing variables that did not change or weren't referenced yet
      for (const name of Object.keys(variableHistory)) {
        if (currentVarsSnapshot[name] === undefined) {
          variableHistory[name].push(null);
        }
      }

      // Push state snapshot step
      steps.push({
        stepIndex: steps.length,
        lineIndex: pc,
        variables: currentVarsSnapshot,
        variableHistory: { ...variableHistory },
        targetVariable,
        stdout,
        currentOutputLine,
        explanation,
        indent: line.indent,
        isConditionEvaluation,
        conditionResult,
        loopContext: activeLoopContext,
        hasBreak,
        hasContinue,
      });

      // Advance program counter
      pc = nextPc;
    }

    if (stepCount >= maxSteps) {
      // Create warning pseudo-step for infinite loop detection
      const prevStep = steps[steps.length - 1];
      steps.push({
        stepIndex: steps.length,
        lineIndex: prevStep ? prevStep.lineIndex : 0,
        variables: prevStep ? prevStep.variables : {},
        variableHistory: prevStep ? prevStep.variableHistory : {},
        stdout: stdout + "\n[경고] 가상 실행 엔진 안전 제한수(450 스텝)를 초과하여, 무한 루프 방지를 위해 실행을 조기 강제 종료했습니다.",
        explanation: "안전 경고: 반복 횟수가 너무 많거나 탈출 조건식 피드백에 문제가 있어, 브라우저가 정지되는 것을 방지하기 위해 450단계에서 강제 중단되었습니다. 코드를 조절해 보세요.",
        indent: 0,
        isConditionEvaluation: false,
      });
    }

    return {
      success: true,
      steps,
    };

  } catch (err: any) {
    return {
      success: false,
      steps,
      error: {
        lineIndex: pc,
        message: err.message,
      },
    };
  }
}

// Built-in presets for starter learning templates
export const CODE_TEMPLATES: CodeTemplate[] = [
  {
    id: "range-sum",
    name: "range() 함수를 이용한 1부터 10까지 누적합 구하기",
    difficulty: "초급",
    category: "for",
    description: "가장 기본적인 range 수열 반복문입니다. 1부터 10까지 돌면서 total 변수에 숫자를 하나씩 누적하여 더해 나갑니다.",
    code: `total = 0
for i in range(1, 11):
    total += i
    print(f"현재 i: {i}, 누적 합계: {total}")`,
    hints: [
      "range(1, 11)은 1부터 시작해 11 미만인 10까지 반복합니다.",
      "total += i 구문은 total = total + i 와 같은 복합 대입 작용입니다.",
      "메모리 공간에서 total 변수가 계단식으로 우상향하는 추이를 차트에서 확인하세요."
    ]
  },
  {
    id: "list-iteration",
    name: "과일 목록 순회 및 조건 필터링 (If 분기)",
    difficulty: "초급",
    category: "conditional",
    description: "리스트 자료형 안에 있는 아이템들을 하나씩 읽으면서, 특정 조건(글자수 5자 이상)에 동조하는 항목들만 카운트해 봅니다.",
    code: `fruits = ["apple", "kiwi", "banana", "egg", "melon"]
count = 0

for item in fruits:
    length = len(item) # 시뮬레이터에서는 JS 문자열 길이로 평가됩니다
    if len(item) >= 5:
        count += 1
        print(f"필터링 합격: {item} (글자수 {len(item)})")
    else:
        print(f"탈락: {item}")
        
print(f"최종 5자 이상 과일 수: {count}")`,
    hints: [
      "파이썬 리스트의 대괄호 [] 구조는 JS의 array 구조로 자동 맵핑되어 시뮬레이션됩니다.",
      "'apple'은 5글자, 'kiwi'는 4글자, 'banana'는 6글자, 'egg'는 3글자, 'melon'은 5글자입니다.",
      "if/else 블록에서 들여쓰기를 기준으로 선택 구간만 실행되는 흐름을 지켜보세요."
    ]
  },
  {
    id: "while-break-search",
    name: "While 무한루프 탈출 및 Break 제어하기",
    difficulty: "중급",
    category: "while",
    description: "조건을 True로 지정해 무한루프를 돌리면서, 변수 x가 7에 도달하는 조건 만족 시 break 키워드로 즉각 탈출하는 시방서입니다.",
    code: `x = 1

while True:
    print(f"검사 대상 x: {x}")
    if x == 7:
        print("조건 만족! 루프를 강제로 중단합니다.")
        break
    x += 2`,
    hints: [
      "True가 조건이므로 break가 없으면 이 코드는 컴퓨터 자원을 계속해서 소모하는 무한 루프가 됩니다.",
      "x는 1 -> 3 -> 5 -> 7 로 진행하다 7이 됐을 때 if 조건식이 참이 되어 break가 실행됩니다.",
      "break 문을 실행하자마자 pc(프로그램 카운터)가 loop의 exitLine으로 수직 낙하 점프하는 동작을 관측하세요."
    ]
  },
  {
    id: "nested-for-loop",
    name: "이중 Nested Loop: 구구단 2단-3단 출력 클래스",
    difficulty: "중급",
    category: "nested",
    description: "중첩된 반복문의 흐름을 이해하는 고전 코스입니다. 바깥 루프가 1번 돌 때, 안쪽 루프가 여러 바퀴 도는 기작을 타임라인으로 직접 추적합니다.",
    code: `for dan in range(2, 4):
    print(f"--- {dan}단 시작 ---")
    for i in range(1, 4):
        result = dan * i
        print(f"{dan} x {i} = {result}")`,
    hints: [
      "바깥 루프 dan 변수가 2일 때, 안쪽 루프 i 변수가 1 -> 2 -> 3 순회 후 안쪽 루프 종료.",
      "그 다음 바깥 루프 dan이 3이 되고, 안쪽 루프 i가 다시 1 -> 2 -> 3으로 초기화되어 순회합니다.",
      "이중 반복문을 돌릴 때 메모리 셀에 두 변수가 실시간으로 수시 회전하는 양상을 파악하세요."
    ]
  },
  {
    id: "fibonacci",
    name: "피보나치 수열(Fibonacci) 항 8개 계산",
    difficulty: "고급",
    category: "while",
    description: "반복문 내부에서 두 개의 변수를 교수형태로 교환(Dynamic Programming의 기초)하여 수열의 다음 항들을 조작하는 시뮬레이션입니다.",
    code: `a = 0
b = 1
count = 1

while count <= 8:
    print(f"피보나치 {count}번째 항: {a}")
    next_num = a + b
    a = b
    b = next_num
    count += 1`,
    hints: [
      "수열의 각 항은 바로 앞 두 항의 합과 같습니다: 0, 1, 1, 2, 3, 5, 8, 13",
      "a, b = b, a + b 방식을 이해하기 쉽도록 next_num 임시 변수를 사용해 교환하였습니다.",
      "각 슬라이드 단계를 넘기며 변수 a, b가 어떻게 궤적을 갱신하는지 차트 밴드로 분석하세요."
    ]
  }
];

// Expression helper completed and unified directly into main evaluatePyExpr function.
