import * as vscode from 'vscode';
import { AgentConfig } from '../agents/registry';
import { CapturedContext } from '../context/captureContext';

export interface PromptOptions {
  agent: AgentConfig;
  context: CapturedContext;
  task: string;
  includeReasoningLoop?: boolean;
}

export function buildCABEPrompt(options: PromptOptions): string {
  const { agent, context, task, includeReasoningLoop = true } = options;

  const sections: string[] = [];

  // 1. Agent Activation Protocol
  sections.push(agent.activationProtocol);
  sections.push('');

  // 2. Workspace Context
  const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
  if (workspaceFolder) {
    sections.push('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    sections.push('📁 WORKSPACE CONTEXT');
    sections.push('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    sections.push('');
    sections.push(`WORKSPACE PATH: ${workspaceFolder.uri.fsPath}`);
    sections.push(`CREATE FILES IN: ${workspaceFolder.uri.fsPath}`);
    sections.push('');
    sections.push('FILE CREATION RULES:');
    sections.push(`• Create all files in: ${workspaceFolder.uri.fsPath}`);
    sections.push('• Use relative paths from workspace root');
    sections.push('• Make files visible in VS Code Explorer');
    sections.push('• Do NOT create files in temporary directories');
    sections.push('• Ensure files persist after chat session ends');
    sections.push('');
  }

  // 3. Task Section
  sections.push('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  sections.push('📋 TASK');
  sections.push('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  sections.push('');
  sections.push(task);
  sections.push('');

  // 4. Project Context
  sections.push('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  sections.push('🗂️ PROJECT CONTEXT');
  sections.push('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  sections.push('');
  sections.push(`FILE: ${context.filePath}`);
  sections.push(`LANGUAGE: ${context.language}`);
  sections.push(`LINES: ${context.lineNumbers.start}-${context.lineNumbers.end}`);
  sections.push('');

  // 5. Dependencies
  if (Object.keys(context.dependencies).length > 0) {
    sections.push('DEPENDENCIES:');
    Object.entries(context.dependencies).slice(0, 10).forEach(([name, version]) => {
      sections.push(`  • ${name}@${version}`);
    });
    sections.push('');
  }

  // 6. Imports
  if (context.imports.length > 0) {
    sections.push('IMPORTS:');
    context.imports.slice(0, 15).forEach(imp => {
      sections.push(imp);
    });
    sections.push('');
  }

  // 7. Code to Analyze
  sections.push('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  sections.push('🔍 CODE TO ANALYZE');
  sections.push('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  sections.push('');
  sections.push(`\`\`\`${context.language}`);
  sections.push(context.selectedCode);
  sections.push('```');
  sections.push('');

  // 8. Surrounding Context (optional)
  if (context.surroundingCode) {
    sections.push('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    sections.push('📐 SURROUNDING CONTEXT (for reference)');
    sections.push('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    sections.push('');
    sections.push(`\`\`\`${context.language}`);
    sections.push(context.surroundingCode);
    sections.push('```');
    sections.push('');
  }

  // 9. Requirements
  if (includeReasoningLoop) {
    sections.push('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    sections.push('🎯 REQUIREMENTS');
    sections.push('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    sections.push('');
    sections.push('1. Follow WHAT → WHY → HOW → REFLECT → AUDIT reasoning loop');
    sections.push('2. Identify ALL production-readiness issues');
    sections.push('3. Provide complete, copy-paste ready fixes');
    sections.push('4. Include security analysis');
    sections.push('5. Suggest tests for critical paths');
    sections.push('6. No pseudocode - only runnable code');
    sections.push('');
    if (workspaceFolder) {
      sections.push('CRITICAL FILE CREATION REQUIREMENTS:');
      sections.push(`• Create ALL files in workspace: ${workspaceFolder.uri.fsPath}`);
      sections.push('• Use relative paths from workspace root');
      sections.push('• Make files immediately visible in VS Code Explorer');
      sections.push('• Ensure files persist after this chat session');
      sections.push('• Do NOT create files in temporary or session directories');
      sections.push('');
    }
    sections.push('BEGIN ANALYSIS:');
  }

  return sections.join('\n');
}
