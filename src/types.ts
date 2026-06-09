/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface CodeTemplate {
  id: string;
  name: string;
  difficulty: "초급" | "중급" | "고급";
  category: "for" | "while" | "nested" | "conditional";
  description: string;
  code: string;
  defaultInput?: { [key: string]: any };
  hints: string[];
}

export interface LoopContext {
  loopType: "for" | "while";
  loopVar?: string;
  collectionName?: string;
  collectionValues?: any[];
  currentIndex?: number;
  currentValue?: any;
  rangeParams?: { start: number; stop: number; step: number };
}

export interface TraceStep {
  stepIndex: number;
  lineIndex: number; // 0-indexed line in the code
  variables: { [name: string]: any };
  variableHistory: { [name: string]: any[] }; // To plot graph of individual variable changes over steps
  targetVariable?: string; // Variable that changed in this step
  stdout: string; // Accumulated console output
  currentOutputLine?: string; // Output generated on this specific line (if any)
  explanation: string; // Friendly Korean explanation of what this line is doing
  indent: number;
  isConditionEvaluation: boolean;
  conditionResult?: boolean;
  loopContext?: LoopContext;
  hasBreak?: boolean;
  hasContinue?: boolean;
}

export interface VMResult {
  success: boolean;
  steps: TraceStep[];
  error?: {
    lineIndex: number;
    message: string;
  };
}

export interface UserConfig {
  theme: "slate" | "ocean" | "sunset" | "terminal";
  playSpeedMs: number;
}
