import * as vscode from 'vscode';
import { AgentRegistry } from '../agents/registry';
import { BotSelector } from '../agents/botSelector';
import { captureContext } from '../context/captureContext';
import { ChatManager } from '../chat/chatManager';
import { showAgentPicker } from '../ui/agentPicker';

export async function reviewCode(
  registry: AgentRegistry,
  chatManager: ChatManager
): Promise<void> {
  try {
    // Show loading with better progress tracking
    await vscode.window.withProgress({
      location: vscode.ProgressLocation.Notification,
      title: '🧠 CABE analyzing your code...',
      cancellable: false
    }, async (progress) => {
      
      // Phase 1: Context capture (15%)
      progress.report({ increment: 0, message: '📁 Capturing code context...' });
      
      // Capture context
      const context = await captureContext();
      if (!context) {
        return;
      }

      // Log workspace context for debugging
      if (context.workspacePath) {
        console.log(`📁 Code review workspace: ${context.workspacePath}`);
      } else {
        console.log('⚠️ No workspace detected for code review - files may be created in temporary location');
      }
      progress.report({ increment: 15, message: '✅ Context captured' });

      // Phase 2: Bot selection (25%)
      progress.report({ increment: 0, message: '🤖 Selecting optimal CABE agent...' });

      // Smart bot selection
      const config = vscode.workspace.getConfiguration('cabe');
      const smartSelectionEnabled = config.get<boolean>('smartSelection', true);
      const defaultAgentName = config.get<string>('defaultAgent', 'auto');
      
      let agent;
      
      if (smartSelectionEnabled && defaultAgentName === 'auto') {
        // Use smart bot selection
        const botSelector = new BotSelector(registry);
        agent = botSelector.selectOptimalBot(context);
        
        // Fallback to default bot if smart selection fails
        if (!agent) {
          agent = botSelector.getDefaultBot();
        }
        
        // Log which bot was selected
        if (agent && 'fullName' in agent) {
          console.log(`🤖 Smart selection: ${agent.fullName} (${agent.emoji})`);
        }
      } else {
        // Use manual agent selection (backward compatibility)
        agent = registry.getAgent(defaultAgentName);
      }
      
      // Final fallback: show agent picker
      if (!agent) {
        const agents = registry.listAgents();
        if (agents.length === 0) {
          vscode.window.showErrorMessage('No CABE agents found. Please check your installation.');
          return;
        }
        agent = await showAgentPicker(agents);
        if (!agent) {
          return;
        }
      }

      progress.report({ increment: 25, message: `✅ Selected: ${'fullName' in agent ? agent.fullName : 'CABE Agent'}` });

      // Phase 3: User confirmation (10%)
      // Show user override option based on configuration
      const showBotSelection = config.get<boolean>('showBotSelection', true);
      const logBotSelection = config.get<boolean>('logBotSelection', true);
      
      if (showBotSelection && agent) {
        // Log bot selection if enabled
        if (logBotSelection && 'fullName' in agent) {
          console.log(`🤖 Bot selected: ${agent.fullName} (${agent.emoji})`);
          if (smartSelectionEnabled && defaultAgentName === 'auto') {
            console.log(`🧠 Smart selection enabled - context analyzed for optimal bot choice`);
          } else {
            console.log(`⚙️ Manual selection - using configured default: ${defaultAgentName}`);
          }
        }

        // Show override dialog for smart selection or when explicitly requested
        if (smartSelectionEnabled && defaultAgentName === 'auto') {
          progress.report({ increment: 0, message: '⏳ Waiting for user confirmation...' });
          
          const overrideAction = await vscode.window.showInformationMessage(
            `🤖 CABE selected: ${'fullName' in agent ? agent.fullName : 'Unknown Bot'} ${'emoji' in agent ? agent.emoji : '🤖'}\n\n` +
            `This bot was chosen based on your code context.\n` +
            `Would you like to use a different bot?`,
            'Change Bot',
            'Continue',
            'Don\'t Ask Again'
          );
          
          if (overrideAction === 'Change Bot') {
            const agents = registry.listAgents();
            agent = await showAgentPicker(agents);
            if (!agent) {
              return;
            }
          } else if (overrideAction === 'Don\'t Ask Again') {
            await config.update('showBotSelection', false, vscode.ConfigurationTarget.Global);
          }
        }
      }

      progress.report({ increment: 10, message: '✅ Agent confirmed' });

      // Phase 4: Build CABE prompt (20%)
      progress.report({ increment: 0, message: '🔨 Building CABE prompt...' });

      const task = `Review the selected code and provide comprehensive analysis following CABE protocol.`;
      
      // Small delay to show the building phase
      await new Promise(resolve => setTimeout(resolve, 300));
      progress.report({ increment: 20, message: '✅ CABE prompt built' });

      // Phase 5: Send to Cursor AI (30%)
      progress.report({ increment: 0, message: '🚀 Sending to Cursor AI...' });
      
      // Send to Cursor AI with progress tracking
      await chatManager.sendToCursorAI(agent, context, task, (increment, message) => {
        progress.report({ increment, message });
      });
      
      progress.report({ increment: 30, message: '✅ Analysis sent to Cursor AI!' });
    });

  } catch (error) {
    vscode.window.showErrorMessage(
      `CABE Error: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}
