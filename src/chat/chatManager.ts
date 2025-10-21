import * as vscode from 'vscode';
import { AgentRegistry } from '../agents/registry';
import { buildCABEPrompt } from '../prompts/compiler';
import { captureContext } from '../context/captureContext';

export class ChatManager {
  private registry: AgentRegistry;

  constructor(registry: AgentRegistry) {
    this.registry = registry;
  }

  /**
   * Send a CABE prompt to Cursor's native AI chat system with progress tracking
   * @param agent The selected agent
   * @param context The captured code context
   * @param task The task description
   * @param progressCallback Optional progress callback function
   */
  async sendToCursorAI(
    agent: any, 
    context: any, 
    task: string, 
    progressCallback?: (increment: number, message: string) => void
  ): Promise<void> {
    try {
      // Phase 1: Build CABE prompt (40% of AI work)
      if (progressCallback) {
        progressCallback(0, '🔨 Building CABE prompt...');
      }
      
      const prompt = buildCABEPrompt({
        agent: agent,
        context: context,
        task: task,
        includeReasoningLoop: true
      });

      // Simulate prompt building time
      await new Promise(resolve => setTimeout(resolve, 400));
      
      if (progressCallback) {
        progressCallback(40, '✅ CABE prompt built');
      }

      // Phase 2: Prepare for Cursor integration (30% of AI work)
      if (progressCallback) {
        progressCallback(0, '🔧 Preparing Cursor integration...');
      }

      // Get Cursor integration setting
      const config = vscode.workspace.getConfiguration('cabe');
      const integrationMode = config.get<string>('cursorIntegration', 'native');

      // Simulate preparation time
      await new Promise(resolve => setTimeout(resolve, 300));

      if (progressCallback) {
        progressCallback(30, '✅ Integration prepared');
      }

      // Phase 3: Send to Cursor AI (30% of AI work)
      if (progressCallback) {
        progressCallback(0, '📤 Sending to Cursor AI...');
      }

      if (integrationMode === 'native') {
        // Use Cursor's native AI chat system
        await this.sendToNativeCursorAI(prompt, progressCallback);
      } else {
        // Fallback to clipboard
        await this.copyToClipboard(prompt, progressCallback);
      }

      if (progressCallback) {
        progressCallback(30, '✅ Sent to Cursor AI');
      }

    } catch (error) {
      vscode.window.showErrorMessage(
        `CABE Error: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  /**
   * Send prompt to Cursor's native AI chat system with progress tracking
   */
  private async sendToNativeCursorAI(
    prompt: string, 
    progressCallback?: (increment: number, message: string) => void
  ): Promise<void> {
    try {
      // Copy prompt to clipboard
      if (progressCallback) {
        progressCallback(0, '📋 Copying prompt to clipboard...');
      }
      
      await vscode.env.clipboard.writeText(prompt);
      
      // Simulate clipboard operation
      await new Promise(resolve => setTimeout(resolve, 200));
      
      if (progressCallback) {
        progressCallback(15, '✅ Prompt copied to clipboard');
      }

      // Show notification with instructions
      if (progressCallback) {
        progressCallback(0, '💬 Showing notification...');
      }

      const action = await vscode.window.showInformationMessage(
        `🧠 CABE prompt ready! The structured prompt has been copied to your clipboard.`,
        'Open Cursor AI Chat',
        'Copy Again',
        'Dismiss'
      );

      if (progressCallback) {
        progressCallback(15, '✅ Notification shown');
      }

      if (action === 'Open Cursor AI Chat') {
        // Try to open Cursor's AI chat
        if (progressCallback) {
          progressCallback(0, '🚀 Opening Cursor AI Chat...');
        }
        
        await vscode.commands.executeCommand('workbench.action.chat.open');
        
        if (progressCallback) {
          progressCallback(15, '✅ Cursor AI Chat opened');
        }
      } else if (action === 'Copy Again') {
        await vscode.env.clipboard.writeText(prompt);
        vscode.window.showInformationMessage('✅ CABE prompt copied to clipboard again!');
        
        if (progressCallback) {
          progressCallback(15, '✅ Prompt copied again');
        }
      } else {
        if (progressCallback) {
          progressCallback(15, '✅ User dismissed notification');
        }
      }

    } catch (error) {
      // Fallback to clipboard only
      await this.copyToClipboard(prompt, progressCallback);
    }
  }

  /**
   * Copy prompt to clipboard as fallback with progress tracking
   */
  private async copyToClipboard(
    prompt: string, 
    progressCallback?: (increment: number, message: string) => void
  ): Promise<void> {
    if (progressCallback) {
      progressCallback(0, '📋 Copying to clipboard...');
    }
    
    await vscode.env.clipboard.writeText(prompt);
    
    if (progressCallback) {
      progressCallback(50, '✅ Copied to clipboard');
    }
    
    vscode.window.showInformationMessage(
      '✅ CABE prompt copied to clipboard! Paste it into Cursor AI chat.'
    );
  }

  /**
   * Get available agents for selection
   */
  getAvailableAgents(): any[] {
    return this.registry.listAgents();
  }

  /**
   * Get agent by name
   */
  getAgent(name: string): any {
    return this.registry.getAgent(name);
  }

  dispose(): void {
    // No cleanup needed for Cursor integration
  }
}
